# Premium design and motion review

## Resources consulted

- [21st.dev](https://21st.dev/): component discovery and hover-preview/card interaction patterns. No component source was copied or installed; there is no dependency on its registry.
- [Astryx](https://astryx.atmeta.com/): restrained surfaces, typography, control consistency and small interaction details. Its site states React 19+ and StyleX; this preview uses React 18 and scoped CSS, so no Astryx integration or StyleX migration was attempted.
- [Motion](https://motion.dev/): coherent gesture, entrance and spring principles. Motion/Framer Motion was not already installed in this isolated module; the brief permits lightweight alternatives. The implementation uses original scoped CSS/SVG and a small damped-spring hook instead of adding the runtime.

No third-party component implementation, paid template or screenshot artwork was copied. Existing React and Lucide dependencies retain their package licenses. The referenced design screenshot was not present in the supplied attachment, so this review does not claim pixel matching to it.

## Composition decisions

- One midnight surface with cyan for selection/structure, violet for learning and amber/coral only for supplied alerts.
- A larger map and restrained inline metrics strip, rather than repeating equal cards across the page.
- Router is a luminous visual center where a router exists in supplied data. A missing router still produces an abstract schematic center, never a fabricated discovered host.
- Inspector and Risk Story share a right-hand rail. Keeping its position relative rather than sticky avoids awkward alignment when a story is taller than the viewport.
- Device icons remain one Lucide vector language with layered panels, a small edge highlight, gentle halo and independent warning control. No emojis or raster stock assets.
- The warning opens an educational story grounded in the selected device/finding. Hypothetical consequences, virtual controls and actual evidence are visibly distinct.

## Motion contract

- Selection: actual damped spring (stiffness 290, damping 25) on an inner SVG group; no React rendering loop. Hover target 1.065, selection target 1.12.
- Entrance: short staggered opacity reveal and normalized path drawing; no simulated scan in progress.
- Ambient: two-pixel float and slow illustrative packet movement, limited to twelve moving graph particles.
- Feedback: selected line brightens, unrelated devices dim moderately, and keyboard focus gets equivalent emphasis.
- Side panel/story: small 5–8 px fade/translate transition; slider changes route/barrier colors and opacity smoothly.
- Senior and prefers-reduced-motion: no float, entrance or packet animation; spring jumps directly to its target.
- Large-network budget: float/spring disabled above 40 devices; SVG layout remains deterministic and zoom/pan/dropdown remain available.

These animation values are product presentation policies, not official cybersecurity requirements. Animations never indicate actual network telemetry or change a finding/score.

## Actual visual review

Chromium captures were inspected at desktop and mobile viewport sizes. Reviewed node spacing, glowing connection restraint, hierarchy, readable primary copy, panel alignment and the camera comparison scene. A discovered tall-panel sticky-alignment issue was corrected before final capture. Overflow was checked at 320, 375, 768, 1280 and 1600 px.

Native slider Home/End, real pointer pan, warning-to-story navigation, virtual controls, safe-device behavior, reduced-motion and RO/Senior switching were exercised. This is not physical-device testing, screen-reader certification or a frame-rate benchmark. See screenshots/ and VERIFICATION.md.
