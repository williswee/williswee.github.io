---
name: "Willis Wee — Chapters"
description: "Minimalistic, artisanal, strictly monochrome dark-first editorial architecture for williswee.com"
colors:
  plane-0: "#070707"
  plane-1: "#0F0F0F"
  plane-2: "#161616"
  plane-3: "#0C0C0C"
  plane-4: "#060606"
  fg: "#F2F2F0"
  fg-soft: "#CBCBC6"
  fg-muted: "#A1A19B"
  hairline: "rgba(242, 242, 240, 0.14)"
  hairline-strong: "rgba(242, 242, 240, 0.36)"
  paper-bg: "#F0EFEA"
  paper-fg: "#0B0B0B"
  paper-soft: "#333330"
  paper-muted: "#555550"
  paper-line: "rgba(11, 11, 11, 0.16)"
  paper-input-bg: "#FFFFFF"
  paper-input-border: "rgba(11, 11, 11, 0.28)"
  dock-bg: "rgba(15, 15, 15, 0.94)"
typography:
  display:
    fontFamily: "'Bricolage Grotesque', -apple-system, BlinkMacSystemFont, sans-serif"
    weights: [400, 500, 600, 700]
  body:
    fontFamily: "'Onest', -apple-system, BlinkMacSystemFont, sans-serif"
    weights: [400, 500, 600]
    italic: false
---

# Design System — Chapters (`williswee.com`)

## Aesthetic Direction
- **Minimalistic, artisanal, craftsmanship-first, strictly black-and-white (dark-mode default).**
- Zero-build static vanilla HTML, CSS (`/chapters.css`), and JavaScript (`/chapters.js`).
- **Stepped-obsidian tonal planes** (`#070707` → `#0F0F0F` → `#161616` → `#0C0C0C` → `#060606`) separate chapters cleanly without gratuitous card boxes or colored gradients.
- **Architectural 0px geometry:** Sharp corners everywhere, 1px hairline borders, exact `1120px` outer spine and `680px` centered essay spine.
- **Inset lit-paper plates (`#F0EFEA` / `#0B0B0B`):** Reserved intentionally for Coaching invitations, the Coaching contact form, and inverted Writing spotlight selection.

## Typography
- **Display:** `Bricolage Grotesque` (optical size `12..96`, weights `400–700`, tight display tracking `-0.025em` to `-0.03em`).
- **Body:** `Onest` (weights `400–600`, no italic cut — never rely on faux italics; `em` is upright with `--fg` + `font-weight: 500`, and blockquotes use a `2px solid var(--fg)` left border).
- **Hero punctuation rule:** Statement period on Home (`Building for joy.`) and 404 (`Off the map.`); clean noun-phrase titles without trailing periods on subpages (`Work`, `Coaching as comrades`, `Writing`, `Randomly fun projects`, `Books`, `My user guide`, `Gratitude`).

## Media & Monochrome Purity
- All essay photography, diagrams, and video posters rest in grayscale (`grayscale(100%) contrast(1.04)`) and reveal natural color on interaction/play.
- Inline expressive emojis are wrapped in `.emoji-mono` (`grayscale(100%)`).
- `Play` is strictly media-free (a crisp 2-column monochrome specimen grid).
- Video demos render a click-to-play monochrome poster facade with an inverted obsidian `Play demo` badge and subtle radial scrim.

## Interaction Patterns
- **Unified Random Pick Spotlight + Floating Pick Dock** (`initChaptersSpotlight`): Shared across Writing, Play, Books, and Gratitude — dims non-selected items, snaps long distances cleanly into safe viewport bounds, and provides `Random again` / `Open` / `Top` / `Exit`.
- **Interactive Singlish `lah`:** Hover/focus on desktop, tap toggle on mobile, with dynamically tracked caret position (`--lah-arrow-x`).
- **Minimalist Tennis Rally SVG:** Animated struck-ball rally on Home (`#connect`), automatically pausing offscreen and honoring `prefers-reduced-motion`.
- **Accessibility & Mobile:** ≥44px touch targets on mobile, `16px` (`1rem`) minimum input font size to prevent iOS Safari zoom, inverted `:focus-visible` and `::selection` on lit-paper surfaces, and zero horizontal overflow at `390px`.
