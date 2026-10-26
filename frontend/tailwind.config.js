/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      "colors": {
        // Theme Palette Tokens: Charcoal Gray, Moonlit Silver, Signal Red
        "charcoal": "#25282D",
        "charcoal-dark": "#1D2024",
        "charcoal-surface": "#2F3339",
        "charcoal-border": "#3B4048",
        "silver": "#E8EDF3",
        "silver-light": "#F4F6F9",
        "silver-gray": "#D5DCE5",
        "silver-text-dark": "#DCE2EA",
        "slate-muted": "#606A78",
        "signal-red": "#F21D2F",
        "signal-red-hover": "#D91425",
        "red-subtle": "#FCE7E9",
        "red-muted-border": "#F3B8BE",

        // Core Palette Direct Tokens
        "amber": "#FFD28A",
        "peach": "#FF9B86",
        "pink": "#E87DBA",
        "plum-deep": "#24172A",
        "plum-dark": "#493047",
        "plum-rose": "#713A53",
        "light-ivory": "#F8F5F1",
        "warm-border": "#E6DAD8",

        // Workspace & CSS Variables
        "background": "#F8F5F1",
        "foreground": "var(--foreground)",
        "card": "var(--card)",
        "card-foreground": "var(--card-foreground)",
        "popover": "var(--popover)",
        "popover-foreground": "var(--popover-foreground)",
        "muted": "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        "accent": "#FF9B86",
        "accent-foreground": "#24172A",
        "destructive": "#C53030",
        "border": "#E6DAD8",
        "input": "#E6DAD8",
        "ring": "#E87DBA",
        
        // Surface Tokens
        "surface": "#F8F5F1",
        "surface-card": "#FFFFFF",
        "surface-container-low": "#FAF6F3",
        "surface-container": "#F3ECE7",
        "surface-container-high": "#EDE3DC",
        "surface-container-highest": "#E6DAD8",
        "canvas-bg": "#F8F5F1",
        
        // Text Tokens on Light Surfaces
        "on-background": "#292033",
        "on-surface": "#292033",
        "text-primary": "#292033",
        "text-secondary": "#685F6B",
        "text-tertiary": "#948B96",

        // Primary Brand / Deep Plum Action Tokens
        "primary": "#24172A",
        "primary-foreground": "#FFFFFF",
        "on-primary": "#FFFFFF",
        "primary-container": "#493047",
        "on-primary-container": "#FFD28A",

        // Secondary / Rose-Plum Tokens
        "secondary": "#713A53",
        "secondary-foreground": "#FFFFFF",
        "on-secondary": "#FFFFFF",
        "secondary-container": "#FFD28A",
        "on-secondary-container": "#24172A",
        "secondary-fixed": "#FF9B86",
        "on-secondary-fixed": "#24172A",

        // Tertiary / Peach Tokens
        "tertiary": "#FF9B86",
        "on-tertiary": "#24172A",
        "tertiary-container": "#FFE5DC",
        "on-tertiary-container": "#493047",

        // Semantic & Error Tokens
        "error": "#C53030",
        "on-error": "#FFFFFF",
        "error-container": "#FDE8E8",
        "on-error-container": "#5C1D1E",

        // Warm Border Tokens
        "border-subtle": "#EFE7E5",
        "border-strong": "#E6DAD8",
        "outline": "#CFC2C0",
        "outline-variant": "#E6DAD8",
        "border-border-light": "#EFE7E5",

        // Explicit Accent Tokens
        "accent-amber": "#FFD28A",
        "accent-peach": "#FF9B86",
        "accent-pink": "#E87DBA",

        // Inverses & Legacy Compatibility
        "inverse-surface": "#24172A",
        "inverse-on-surface": "#F8F5F1",
        "semantic-teal-light": "#F3ECE7",
        "semantic-teal-dark": "#713A53",
        "semantic-amber-light": "#FFF3E0",
        "semantic-amber-dark": "#D9822B",
        "semantic-red-light": "#FDE8E8",
        "semantic-red-dark": "#9E2A2B",
        "semantic-red": "#C53030",
      },
      "borderRadius": {
        "DEFAULT": "0.125rem",
        "lg": "0.25rem",
        "xl": "0.5rem",
        "full": "0.75rem"
      },
      "spacing": {
        "gutter": "1.5rem",
        "margin-mobile": "1rem",
        "gutter-mobile": "0.75rem",
        "space-lg": "1.5rem",
        "margin": "2rem",
        "space-sm": "0.5rem",
        "space-md": "1rem",
        "space-xl": "2rem",
        "space-xs": "0.25rem"
      },
      "fontFamily": {
        "body-lg": [ "Inter", "sans-serif" ],
        "label-md": [ "Inter", "sans-serif" ],
        "headline-md": [ "Lora", "serif" ],
        "title-md": [ "Inter", "sans-serif" ],
        "headline-lg": [ "Lora", "serif" ],
        "label-lg": [ "Inter", "sans-serif" ],
        "title-sm": [ "Inter", "sans-serif" ],
        "code-metric": [ "Inter", "sans-serif" ],
        "body-sm": [ "Inter", "sans-serif" ],
        "body-md": [ "Inter", "sans-serif" ],
        "display-lg": [ "Lora", "serif" ],
        "headline-sm": [ "Lora", "serif" ],
        "headline-lg-mobile": [ "Lora", "serif" ],
        "label-sm": [ "Inter", "sans-serif" ],
        "display": [ "Lora", "serif" ],
        "sans": [ "Inter", "sans-serif" ]
      },
      "fontSize": {
        "body-lg": [ "16px", { "lineHeight": "26px", "letterSpacing": "0em", "fontWeight": "400" } ],
        "label-md": [ "12px", { "lineHeight": "16px", "letterSpacing": "0.01em", "fontWeight": "500" } ],
        "headline-md": [ "24px", { "lineHeight": "32px", "letterSpacing": "-0.01em", "fontWeight": "500" } ],
        "title-md": [ "16px", { "lineHeight": "24px", "letterSpacing": "0em", "fontWeight": "500" } ],
        "headline-lg": [ "32px", { "lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "400" } ],
        "label-lg": [ "13px", { "lineHeight": "20px", "letterSpacing": "0.01em", "fontWeight": "500" } ],
        "title-sm": [ "14px", { "lineHeight": "22px", "letterSpacing": "0em", "fontWeight": "500" } ],
        "code-metric": [ "14px", { "lineHeight": "20px", "letterSpacing": "0em", "fontWeight": "500" } ],
        "body-sm": [ "14px", { "lineHeight": "22px", "letterSpacing": "0em", "fontWeight": "400" } ],
        "body-md": [ "15px", { "lineHeight": "24px", "letterSpacing": "0em", "fontWeight": "400" } ],
        "display-lg": [ "48px", { "lineHeight": "56px", "letterSpacing": "-0.03em", "fontWeight": "400" } ],
        "headline-sm": [ "20px", { "lineHeight": "28px", "letterSpacing": "-0.01em", "fontWeight": "500" } ],
        "headline-lg-mobile": [ "28px", { "lineHeight": "36px", "letterSpacing": "-0.02em", "fontWeight": "400" } ],
        "label-sm": [ "11px", { "lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "500" } ]
      },
      "animation": {
        "marquee": "marquee 40s linear infinite"
      },
      "keyframes": {
        "marquee": {
          "0%": { "transform": "translateX(0%)" },
          "100%": { "transform": "translateX(-50%)" }
        }
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
}
