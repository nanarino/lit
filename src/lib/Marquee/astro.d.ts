import { MarqueeProps } from "."

declare global {
    namespace astroHTML.JSX {
        interface IntrinsicElements {
            "na-marquee": MarqueeProps & HTMLAttributes
        }
    }
}
