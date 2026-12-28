import { NanarinoLitComponent } from "../base"
import { html, css, type PropertyValues } from "lit"
import { customElement, property } from "lit/decorators.js"

export interface CurrentMomentProps {
    locales?: Intl.LocalesArgument
}

@customElement("na-current-moment")
export class CurrentMoment
    extends NanarinoLitComponent
    implements CurrentMomentProps
{
    date: string = ""
    time: string = ""
    weekday: string = ""
    private timer?: number

    @property({ attribute: "locales", type: String })
    locales?: Intl.LocalesArgument

    private getHtmlLang(): string {
        const doc =
            this.ownerDocument ??
            (typeof document !== "undefined" ? document : undefined)
        const ownLang = doc?.documentElement?.lang?.trim()
        if (ownLang) return ownLang

        let win: Window | null | undefined = doc?.defaultView
        try {
            while (win && win.parent && win.parent !== win) {
                win = win.parent
                try {
                    const parentLang =
                        win.document?.documentElement?.lang?.trim()
                    if (parentLang) return parentLang
                } catch {
                    // Cross-origin parent cannot expose document; keep climbing
                }
            }
        } catch {
            // Ignore restricted environment access errors
        }

        return ""
    }

    private resolveLocales(): Intl.LocalesArgument {
        if (typeof this.locales === "string") {
            const trimmed = this.locales.trim()
            if (trimmed) return trimmed
        } else if (Array.isArray(this.locales)) {
            if (this.locales.length > 0) return this.locales
        } else if (this.locales) {
            return this.locales
        }
        return this.getHtmlLang() || "en"
    }

    private updateMoment() {
        const now = new Date()
        const locales = this.resolveLocales()
        this.date = now.toLocaleDateString(locales, {
            month: "long",
            day: "numeric",
        })
        this.time = now.toLocaleTimeString(locales, {
            hour: "2-digit",
            minute: "2-digit",
        })
        this.weekday = now.toLocaleDateString(locales, {
            weekday: "long",
        })
    }

    refresh() {
        this.updateMoment()
        this.requestUpdate()
    }

    protected willUpdate(changed: PropertyValues): void {
        if (changed.has("locales")) {
            this.updateMoment()
        }
    }

    constructor() {
        super()
    }

    connectedCallback(): void {
        super.connectedCallback()
        this.refresh()
        this.timer = window.setInterval(() => this.refresh(), 1000 * 60)
    }

    disconnectedCallback(): void {
        super.disconnectedCallback()
        if (this.timer) {
            clearInterval(this.timer)
        }
    }

    render() {
        return html`
            <section class="na-paragraph">
                <span class="date">${this.date}</span>
                <span class="weekday">${this.weekday}</span>
            </section>
            <section class="na-paragraph time" data-size="1">
                ${this.time}
            </section>
        `
    }

    static styles = css`
        :host {
            display: inline-grid;
        }

        :host([data-primary]) {
            color: oklch(var(--color-current-moment, var(--primary-7)));
        }

        section.na-paragraph {
            margin: 0;
            display: flex;
            justify-content: space-evenly;
            gap: 0.5em;
        }

        .date {
            font-family: var(
                --font-family-current-moment-date,
                var(--font-family-base)
            );
        }
        .weekday {
            font-family: var(
                --font-family-current-moment-weekday,
                var(--font-family-base)
            );
        }
        .time {
            font-family: var(
                --font-family-current-moment-time,
                var(--font-family-mono)
            );
        }
    `
}
