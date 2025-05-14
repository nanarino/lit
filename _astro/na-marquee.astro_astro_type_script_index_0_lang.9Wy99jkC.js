import{c as e,i as t,t as n}from"./lit.Brktq9T3.js";import{i as r,r as i,t as a}from"./decorate.Btuv3VDW.js";import{t as o}from"./query.Bzezxcoc.js";var s=class extends n{constructor(){super(),this.hoverPause=!1,this.speed=80,this.limit=0,this.fresh=[],this.loop=[],this.cursor=0,this.active=[],this.raf=0,this.lastTime=0,this.running=!1,this.hovering=!1,this.listening=!1,this.frame=e=>{if(this.raf=0,this.running){if(this.lastTime&&!this.shouldPause()&&this.speed>0){let t=Math.min(e-this.lastTime,100),n=this.speed*t/1e3;for(let e of this.active)e.x-=n}this.lastTime=e,this.reap(),this.ensureTail(),this.applyX(),this.active.length&&this.toggleAttribute(`data-idle`,!1),!this.active.length&&!this.hasMore()?this.idle():this.raf=requestAnimationFrame(this.frame)}},this.onEnter=()=>{this.hovering=!0},this.onLeave=()=>{this.hovering=!1},this.onVisibility=()=>{this.lastTime=0},this.setAttribute(`data-idle`,``)}push(e){let t=this.toHTML(e);t&&(this.fresh.push({html:t}),this.dropUnseenLoopTail(),this.kick())}toHTML(e){if(typeof e==`string`){let t=document.createElement(`p`);return t.className=`na-paragraph`,t.style.margin=`0`,t.textContent=e,t.outerHTML}if(e instanceof Element)return e.outerHTML;if(e instanceof Node){let t=document.createElement(`div`);return t.append(e.cloneNode(!0)),t.innerHTML}return``}mount(e){let t=document.createElement(`div`);t.innerHTML=e;let n=t.firstElementChild;if(n instanceof HTMLElement)return n;let r=document.createElement(`span`);return r.textContent=t.textContent??``,r}capacity(){return this.limit>0?Math.floor(this.limit):0}admit(e){let t=this.capacity();if(!(t<1)){for(;this.loop.length>=t;)this.loop.shift(),this.cursor>0&&this.cursor--;this.loop.push(e),this.cursor>=this.loop.length&&(this.cursor=0)}}trimLoop(){let e=this.capacity();if(e<1)this.loop=[],this.cursor=0;else{for(;this.loop.length>e;)this.loop.shift(),this.cursor>0&&this.cursor--;this.cursor>=this.loop.length&&(this.cursor=0)}}takeNext(){let e=this.fresh.shift();if(e)return{entry:e,origin:`fresh`,el:this.mount(e.html),x:0};if(this.capacity()>0&&this.loop.length>0){this.cursor>=this.loop.length&&(this.cursor=0);let e=this.loop[this.cursor];return this.cursor=(this.cursor+1)%this.loop.length,{entry:e,origin:`loop`,el:this.mount(e.html),x:0}}}giveBack(e){e.origin===`fresh`?this.fresh.unshift(e.entry):this.loop.length>0&&(this.cursor=(this.cursor-1+this.loop.length)%this.loop.length)}dropUnseenLoopTail(){let e=this.viewport,t=this.track;if(!e||!t||!this.fresh.length||!this.active.length)return;let n=this.active[this.active.length-1];n&&n.origin===`loop`&&(n.x<e.clientWidth||(this.active.pop(),n.el.remove(),this.giveBack(n)))}ensureTail(){let e=this.track,t=this.viewport;if(!e||!t)return;let n=t.clientWidth;if(n<=0)return;let r=this.active[this.active.length-1];if(r&&r.x+r.el.offsetWidth>n)return;let i=this.takeNext();i&&(e.append(i.el),i.el.offsetWidth<=0?(i.el.remove(),this.giveBack(i)):(i.x=n,this.active.push(i),this.place(i)))}reap(){for(;this.active.length;){let e=this.active[0];if(!e||e.x+e.el.offsetWidth>0)break;this.active.shift(),e.el.remove(),e.origin===`fresh`&&this.admit(e.entry)}}place(e){e.el.style.transform=`translate3d(${e.x}px, 0, 0)`}applyX(){for(let e of this.active)this.place(e)}restoreTrack(){let e=this.track;if(!e)return;let t=this.active.map(e=>e.el);t.length===e.childNodes.length&&t.every((t,n)=>e.childNodes[n]===t)||e.replaceChildren(...t),this.applyX()}hasMore(){return this.fresh.length>0||this.capacity()>0&&this.loop.length>0}kick(){this.isConnected&&(!this.track||!this.viewport?this.updateComplete.then(()=>{this.isConnected&&this.kick()}):this.viewport.clientWidth<=0?this.watchWidth():(this.resizeObserver?.disconnect(),this.resizeObserver=void 0,this.dropUnseenLoopTail(),this.ensureTail(),this.applyX(),this.active.length&&this.toggleAttribute(`data-idle`,!1),this.start()))}start(){this.running||(!this.active.length&&!this.hasMore()?this.idle():(this.running=!0,this.lastTime=0,this.raf=requestAnimationFrame(this.frame)))}idle(){this.stopLoop(),this.active=[],this.track?.replaceChildren(),this.toggleAttribute(`data-idle`,!0)}stopLoop(){this.running=!1,this.lastTime=0,this.raf&&cancelAnimationFrame(this.raf),this.raf=0}watchWidth(){let e=this.viewport;!this.resizeObserver&&e&&(this.resizeObserver=new ResizeObserver(()=>{(this.viewport?.clientWidth??0)>0&&(this.resizeObserver?.disconnect(),this.resizeObserver=void 0,this.kick())}),this.resizeObserver.observe(e))}shouldPause(){return document.hidden||this.hoverPause&&this.hovering}bind(){this.listening||(this.listening=!0,this.addEventListener(`mouseenter`,this.onEnter),this.addEventListener(`mouseleave`,this.onLeave),document.addEventListener(`visibilitychange`,this.onVisibility))}unbind(){this.listening&&(this.listening=!1,this.removeEventListener(`mouseenter`,this.onEnter),this.removeEventListener(`mouseleave`,this.onLeave),document.removeEventListener(`visibilitychange`,this.onVisibility))}connectedCallback(){super.connectedCallback(),this.bind(),this.updateComplete.then(()=>this.kick())}disconnectedCallback(){super.disconnectedCallback(),this.unbind(),this.resizeObserver?.disconnect(),this.resizeObserver=void 0,this.stopLoop()}updated(e){e.has(`limit`)&&this.trimLoop(),this.restoreTrack(),e.has(`limit`)&&this.kick(),super.updated(e)}render(){return t`<div class="viewport"><div class="track"></div></div>`}static{this.styles=e`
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
    `}};a([i({attribute:`hover-pause`,converter:{fromAttribute:e=>e!==null}})],s.prototype,`hoverPause`,void 0),a([i({type:Number})],s.prototype,`speed`,void 0),a([i({type:Number})],s.prototype,`limit`,void 0),a([o(`.viewport`)],s.prototype,`viewport`,void 0),a([o(`.track`)],s.prototype,`track`,void 0),s=a([r(`na-marquee`)],s);