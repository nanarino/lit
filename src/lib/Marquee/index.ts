import { type PropertyValues, html, css, LitElement } from "lit"
import { customElement, property, query } from "lit/decorators.js"

export interface MarqueeProps {
    /** 懸停時暫停，默認關。寫上 `hover-pause` 即開啟 */
    "hover-pause"?: boolean
    /** 滾動速度，像素/秒，默認 80 */
    speed?: number
    /**
     * 循環隊列上限。
     * `0`：來一條播一條，沒有待播內容時元素透明。
     * 大於 `0`：播過一次的消息留在循環隊列，超出時丟掉最舊的。
     */
    limit?: number
}

interface Entry {
    html: string
}

type Origin = "fresh" | "loop"

interface Active {
    entry: Entry
    origin: Origin
    el: HTMLElement
    /** 左緣在視口中的 x。新消息從右緣 viewW 開始 */
    x: number
}

/**
 * 同一行並排滾動。新消息一律從視口最右側進入，不貼着上一條。
 *
 * push → 未播放隊列。空閒立刻開播；還沒入畫的循環重播會被換下。
 * 第一次播放中的不打斷，新消息排在它後面。
 * 完全離開左緣且 limit > 0，才進入循環隊列；超出上限時從最舊的一頭刪。
 * 未播放隊列空了才回到循環隊列。limit 為 0 時不保留，沒有待播內容則宿主透明。
 */
@customElement("na-marquee")
export class Marquee extends LitElement implements MarqueeProps {
    @property({
        attribute: "hover-pause",
        converter: {
            fromAttribute: (value: string | null) => value !== null,
        },
    })
    hoverPause = false

    @property({ type: Number })
    speed = 80

    @property({ type: Number })
    limit = 0

    @query(".viewport")
    private viewport!: HTMLDivElement

    @query(".track")
    private track!: HTMLDivElement

    /** 一次都沒被播放 */
    private fresh: Entry[] = []
    /** 已經播過，按推入順序，最舊在前 */
    private loop: Entry[] = []
    /** 循環隊列下一次要播的下標 */
    private cursor = 0
    /** 正在軌道上的，從左到右 */
    private active: Active[] = []
    private raf = 0
    private lastTime = 0
    private running = false
    private hovering = false
    private listening = false
    private resizeObserver?: ResizeObserver

    constructor() {
        super()
        this.setAttribute("data-idle", "")
    }

    /**
     * 推入一條消息。
     * 字符串會包成 `<p class="na-paragraph" style="margin: 0">`。
     * 傳入節點時只取 HTML，不挪走原來的節點。
     */
    push(content: string | Node) {
        const htmlText = this.toHTML(content)
        if (!htmlText) return
        this.fresh.push({ html: htmlText })
        this.dropUnseenLoopTail()
        this.kick()
    }

    private toHTML(content: string | Node) {
        if (typeof content === "string") {
            const p = document.createElement("p")
            p.className = "na-paragraph"
            p.style.margin = "0"
            p.textContent = content
            return p.outerHTML
        }
        if (content instanceof Element) return content.outerHTML
        if (content instanceof Node) {
            const holder = document.createElement("div")
            holder.append(content.cloneNode(true))
            return holder.innerHTML
        }
        return ""
    }

    private mount(htmlText: string) {
        const holder = document.createElement("div")
        holder.innerHTML = htmlText
        const node = holder.firstElementChild
        if (node instanceof HTMLElement) return node
        const span = document.createElement("span")
        span.textContent = holder.textContent ?? ""
        return span
    }

    private capacity() {
        if (!(this.limit > 0)) return 0
        return Math.floor(this.limit)
    }

    /** 容量不夠時先丟掉最舊的，再把剛播完的放進隊尾 */
    private admit(entry: Entry) {
        const cap = this.capacity()
        if (cap < 1) return
        while (this.loop.length >= cap) {
            this.loop.shift()
            if (this.cursor > 0) this.cursor--
        }
        this.loop.push(entry)
        if (this.cursor >= this.loop.length) this.cursor = 0
    }

    private trimLoop() {
        const cap = this.capacity()
        if (cap < 1) {
            this.loop = []
            this.cursor = 0
            return
        }
        while (this.loop.length > cap) {
            this.loop.shift()
            if (this.cursor > 0) this.cursor--
        }
        if (this.cursor >= this.loop.length) this.cursor = 0
    }

    private takeNext(): Active | undefined {
        const fresh = this.fresh.shift()
        if (fresh) {
            return {
                entry: fresh,
                origin: "fresh",
                el: this.mount(fresh.html),
                x: 0,
            }
        }
        if (this.capacity() > 0 && this.loop.length > 0) {
            if (this.cursor >= this.loop.length) this.cursor = 0
            const entry = this.loop[this.cursor]!
            this.cursor = (this.cursor + 1) % this.loop.length
            return {
                entry,
                origin: "loop",
                el: this.mount(entry.html),
                x: 0,
            }
        }
        return undefined
    }

    private giveBack(item: Active) {
        if (item.origin === "fresh") {
            this.fresh.unshift(item.entry)
            return
        }
        if (this.loop.length > 0) {
            this.cursor =
                (this.cursor - 1 + this.loop.length) % this.loop.length
        }
    }

    /**
     * 尾巴還沒入畫、且是循環重播時，把它讓給新消息。
     * 已經入畫的，以及還在第一次播放的，都不打斷。
     */
    private dropUnseenLoopTail() {
        const view = this.viewport
        const track = this.track
        if (!view || !track || !this.fresh.length || !this.active.length) return
        const last = this.active[this.active.length - 1]
        if (!last || last.origin !== "loop") return
        if (last.x < view.clientWidth) return
        this.active.pop()
        last.el.remove()
        this.giveBack(last)
    }

    /**
     * 右緣空出來才接下一條，並且讓它的左緣對齊視口右緣。
     * 不跟在上一條後面留固定間距。
     */
    private ensureTail() {
        const track = this.track
        const view = this.viewport
        if (!track || !view) return
        const viewW = view.clientWidth
        if (viewW <= 0) return
        const last = this.active[this.active.length - 1]
        if (last && last.x + last.el.offsetWidth > viewW) return
        const next = this.takeNext()
        if (!next) return
        track.append(next.el)
        if (next.el.offsetWidth <= 0) {
            next.el.remove()
            this.giveBack(next)
            return
        }
        next.x = viewW
        this.active.push(next)
        this.place(next)
    }

    /** 完全離開左緣的拿掉；第一次播完的漏進循環隊列 */
    private reap() {
        while (this.active.length) {
            const first = this.active[0]
            if (!first) break
            if (first.x + first.el.offsetWidth > 0) break
            this.active.shift()
            first.el.remove()
            if (first.origin === "fresh") this.admit(first.entry)
        }
    }

    private place(item: Active) {
        item.el.style.transform = `translate3d(${item.x}px, 0, 0)`
    }

    private applyX() {
        for (const item of this.active) this.place(item)
    }

    private restoreTrack() {
        const track = this.track
        if (!track) return
        const nodes = this.active.map(item => item.el)
        const same =
            nodes.length === track.childNodes.length &&
            nodes.every((node, i) => track.childNodes[i] === node)
        if (!same) track.replaceChildren(...nodes)
        this.applyX()
    }

    private hasMore() {
        return (
            this.fresh.length > 0 ||
            (this.capacity() > 0 && this.loop.length > 0)
        )
    }

    private kick() {
        if (!this.isConnected) return
        if (!this.track || !this.viewport) {
            this.updateComplete.then(() => {
                if (this.isConnected) this.kick()
            })
            return
        }
        if (this.viewport.clientWidth <= 0) {
            this.watchWidth()
            return
        }
        this.resizeObserver?.disconnect()
        this.resizeObserver = undefined
        this.dropUnseenLoopTail()
        this.ensureTail()
        this.applyX()
        if (this.active.length) this.toggleAttribute("data-idle", false)
        this.start()
    }

    private start() {
        if (this.running) return
        if (!this.active.length && !this.hasMore()) {
            this.idle()
            return
        }
        this.running = true
        this.lastTime = 0
        this.raf = requestAnimationFrame(this.frame)
    }

    private frame = (now: number) => {
        this.raf = 0
        if (!this.running) return
        if (this.lastTime && !this.shouldPause() && this.speed > 0) {
            const dt = Math.min(now - this.lastTime, 100)
            const dx = (this.speed * dt) / 1000
            for (const item of this.active) item.x -= dx
        }
        this.lastTime = now
        this.reap()
        this.ensureTail()
        this.applyX()
        if (this.active.length) this.toggleAttribute("data-idle", false)
        if (!this.active.length && !this.hasMore()) {
            this.idle()
            return
        }
        this.raf = requestAnimationFrame(this.frame)
    }

    private idle() {
        this.stopLoop()
        this.active = []
        this.track?.replaceChildren()
        this.toggleAttribute("data-idle", true)
    }

    private stopLoop() {
        this.running = false
        this.lastTime = 0
        if (this.raf) cancelAnimationFrame(this.raf)
        this.raf = 0
    }

    private watchWidth() {
        const view = this.viewport
        if (this.resizeObserver || !view) return
        this.resizeObserver = new ResizeObserver(() => {
            if ((this.viewport?.clientWidth ?? 0) > 0) {
                this.resizeObserver?.disconnect()
                this.resizeObserver = undefined
                this.kick()
            }
        })
        this.resizeObserver.observe(view)
    }

    private shouldPause() {
        return document.hidden || (this.hoverPause && this.hovering)
    }

    private bind() {
        if (this.listening) return
        this.listening = true
        this.addEventListener("mouseenter", this.onEnter)
        this.addEventListener("mouseleave", this.onLeave)
        document.addEventListener("visibilitychange", this.onVisibility)
    }

    private unbind() {
        if (!this.listening) return
        this.listening = false
        this.removeEventListener("mouseenter", this.onEnter)
        this.removeEventListener("mouseleave", this.onLeave)
        document.removeEventListener("visibilitychange", this.onVisibility)
    }

    private onEnter = () => {
        this.hovering = true
    }

    private onLeave = () => {
        this.hovering = false
    }

    private onVisibility = () => {
        this.lastTime = 0
    }

    connectedCallback() {
        super.connectedCallback()
        this.bind()
        this.updateComplete.then(() => this.kick())
    }

    disconnectedCallback() {
        super.disconnectedCallback()
        this.unbind()
        this.resizeObserver?.disconnect()
        this.resizeObserver = undefined
        this.stopLoop()
    }

    protected updated(changed: PropertyValues) {
        if (changed.has("limit")) this.trimLoop()
        this.restoreTrack()
        if (changed.has("limit")) this.kick()
        super.updated(changed)
    }

    protected render() {
        return html`<div class="viewport"><div class="track"></div></div>`
    }

    static styles = css`
        :host {
            display: block;
            width: 100%;
            min-width: 0;
            height: var(--line-height-marquee, var(--line-height-body, 1.7em));
            overflow: hidden;
            background: transparent;
            color: inherit;
        }

        :host([data-idle]) {
            opacity: 0;
        }

        .viewport {
            position: relative;
            width: 100%;
            height: 100%;
            overflow: hidden;
            -webkit-mask-image: linear-gradient(
                90deg,
                transparent,
                #000 1.25rem,
                #000 calc(100% - 1.25rem),
                transparent
            );
            mask-image: linear-gradient(
                90deg,
                transparent,
                #000 1.25rem,
                #000 calc(100% - 1.25rem),
                transparent
            );
        }

        .track {
            position: absolute;
            inset: 0;
            overflow: visible;
        }

        .track > .na-paragraph,
        .track > * {
            position: absolute;
            top: 0;
            left: 0;
            display: flex;
            align-items: center;
            height: 100%;
            width: max-content;
            max-width: none;
            margin: 0;
            white-space: nowrap;
            will-change: transform;
        }
    `
}
