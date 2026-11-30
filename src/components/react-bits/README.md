# React Bits components

## DecryptedText

Downloaded 2026-11-12 using the skill helper from https://reactbits.dev/r/DecryptedText-TS-CSS.json.
`DecryptedText.tsx` is the unmodified upstream source (including its longer internal animation engine), covered by adjacent `LICENSE.md`.
It uses the existing Motion dependency. `../ProtectedPlaceholder.tsx` owns the public placeholder text and view/loop settings;
no private data is passed to the animation. The upstream component handles reduced motion and visibility.

Official React Bits component, downloaded 2026-11-12 from:

- https://reactbits.dev/backgrounds/gradient-ascii
- https://reactbits.dev/r/GradientASCII-TS-CSS.json
- https://github.com/DavidHDev/react-bits

`GradientASCII.css` is unmodified. `GradientASCII.tsx` adds optional `introDuration` (seconds, default 2.4), adjusts the horizon field to reduce the dark center and edge hotspots, and adds a pale green central glow. `SiteBackground` enables a 3.2s intro and speed 1. The original TSX SHA256 is `99B516C3A8A8392C7D20114D22537F9FF2040D35AA79F16D6A6A17F409777C2E`.
The adjacent `LICENSE.md` is the upstream MIT + Commons Clause license, downloaded from the author's repository. No additional runtime dependencies are required beyond React and browser WebGL2.

Site-specific theme, animation strength and mounting belong to `../SiteBackground.tsx` and the `.site-background` rule in `../../styles/global.css`. Do not put portfolio-specific configuration into the upstream renderer. Without WebGL2, the site retains its CSS background and content.

## AnimatedContent

Downloaded 2026-11-12 using the global `design--react-bits/scripts/rb-add.mjs` skill helper, with the project's TS-CSS variant:

- https://reactbits.dev/r/AnimatedContent-TS-CSS.json

`AnimatedContent.tsx` is unmodified upstream source; it requires `gsap@^3.13.0`. `../SectionReveal.tsx` owns the shared once-only100px/0.8s section entry settings, and explicitly keeps server-rendered content visible without JavaScript. Terminal animation remains separate.

## TechText headings

Official TS-CSS source downloaded 2026-11-12 through the same global skill:

- https://reactbits.dev/r/TechText-TS-CSS.json

TechText uses Canvas2D without additional runtime dependencies. Its CSS is unmodified; the TSX has a local multiline extension with two-dimensional hit testing. `../HeroTitle.tsx` uses the metrics intro and sweep without persistent guides; `../AsciiSectionTitle.tsx` uses the assemble intro without automatic sweep. The upstream source was rechecked against the registry on 2026-11-13 and remains single-line (SHA256 DAEB82A3D54CCA43865437ED35D4059381B9A6E99D95403A37E270ABC637C05C).

Both adapters wait for the existing Chinese font, preserve semantic headings and plain server-rendered text without JavaScript, and use plain headings for reduced motion.

## ChromaGrid and StarBorder

- https://reactbits.dev/r/ChromaGrid-TS-CSS.json
- https://reactbits.dev/r/StarBorder-TS-CSS.json

The TS-CSS registry sources were checked on 2026-11-30. ChromaGrid retains the upstream pointer tracking, easing, and radial mask. The portfolio supplies its existing project covers and action content as children and keeps color on touch devices, with reduced motion, or without JavaScript.

StarBorder uses the upstream TSX and CSS without additional dependencies. `../projects/ProjectAction.tsx` applies the pale green 7-second orbit to the primary project detail button. Detail, preview, and repository buttons share the site Button component and its corner radius.
