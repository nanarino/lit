import{t as e}from"./base.C-hG5m5r.js";import{c as t,i as n}from"./lit.Brktq9T3.js";import{i as r,r as i,t as a}from"./decorate.Btuv3VDW.js";var o=class extends e{getHtmlLang(){let e=this.ownerDocument??(typeof document<`u`?document:void 0),t=e?.documentElement?.lang?.trim();if(t)return t;let n=e?.defaultView;try{for(;n&&n.parent&&n.parent!==n;){n=n.parent;try{let e=n.document?.documentElement?.lang?.trim();if(e)return e}catch{}}}catch{}return``}resolveLocales(){if(typeof this.locales==`string`){let e=this.locales.trim();if(e)return e}else if(Array.isArray(this.locales)){if(this.locales.length>0)return this.locales}else if(this.locales)return this.locales;return this.getHtmlLang()||`en`}updateMoment(){let e=new Date,t=this.resolveLocales();this.date=e.toLocaleDateString(t,{month:`long`,day:`numeric`}),this.time=e.toLocaleTimeString(t,{hour:`2-digit`,minute:`2-digit`}),this.weekday=e.toLocaleDateString(t,{weekday:`long`})}refresh(){this.updateMoment(),this.requestUpdate()}willUpdate(e){e.has(`locales`)&&this.updateMoment()}constructor(){super(),this.date=``,this.time=``,this.weekday=``}connectedCallback(){super.connectedCallback(),this.refresh(),this.timer=window.setInterval(()=>this.refresh(),6e4)}disconnectedCallback(){super.disconnectedCallback(),this.timer&&clearInterval(this.timer)}render(){return n`
            <section class="na-paragraph">
                <span class="date">${this.date}</span>
                <span class="weekday">${this.weekday}</span>
            </section>
            <section class="na-paragraph time" data-size="1">
                ${this.time}
            </section>
        `}static{this.styles=t`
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
    `}};a([i({attribute:`locales`,type:String})],o.prototype,`locales`,void 0),o=a([r(`na-current-moment`)],o);