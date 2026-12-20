import "react";

// Inline CSS custom properties (style={{ "--i": 2 }}) drive most animations.
declare module "react" {
  interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}
