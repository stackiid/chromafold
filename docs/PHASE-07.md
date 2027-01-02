# Phase 7 review · Geometric gradients and patterns

**Chromafold 0.7.0 is ready for review.** Phase 6 was approved on 14 December 2026. There are now 20 of the [33 planned styles](style-matrix.csv). Work stops here for approval before Phase 8. Nothing was published.

## Review in five minutes

1. Extract the archive and open [the local sample sheet](../examples/patterns/index.html). Choose 1:1, 9:16 and 16:9. The sheet switches between 27 actual SVG exports. The nine square designs include PNG and JSON downloads. No server is needed to browse them.
2. [Start Studio](../README.md#start-locally) and choose **Patterns → Columns**. Your colours stay in place. Select **Prism** to apply the preset. Change Refraction and Envelope, try the two directions and pause the animation. Reduced motion starts paused.
3. Choose **Rings → Solar echo**. Drag the origin. Arrow keys move it by one percentage point and Shift moves by ten. Focus the Ripples slider and use Home and End to test the count limits. Change the frame to 9:16 and confirm the rings stay round.
4. Choose **Save → Save to collection**, wait for **Draft saved**, then reload. Reopen a named copy from Saved. Check the time, origin and colour stops. Share the design in another browser profile with the local server still running.
5. Choose **Waves → Blue hour**. At a locked ratio, scrub and select **Export → Download SVG**. Open the file in a vector editor, select one path in the artwork group and change its fill. Use **Import JSON** to reopen the controls in Studio.

## Presets and files

These square exports use 1080 × 1080 pixels. The six looping designs are paused at 1.650 seconds. Blocks, Beehive and Balls have a fixed composition. The shared palette, colour stop strip, texture tools and history remain available on all nine.

| Style   | Preset      | Controls                                                          | Samples                                                                                                                       |
| ------- | ----------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Stripes | Candy twist | Band count, angle, spacing, waves, softness                       | [SVG](../examples/patterns/Stripes.svg) · [PNG](../examples/patterns/Stripes.png) · [JSON](../examples/patterns/Stripes.json) |
| Bars    | Signal      | Bar count, spacing, envelope, roundness, alignment                | [SVG](../examples/patterns/Bars.svg) · [PNG](../examples/patterns/Bars.png) · [JSON](../examples/patterns/Bars.json)          |
| Columns | Prism       | Column count, spacing, envelope, refraction, direction            | [SVG](../examples/patterns/Columns.svg) · [PNG](../examples/patterns/Columns.png) · [JSON](../examples/patterns/Columns.json) |
| Waves   | Blue hour   | Layers, height, frequency, angle, swell, crest or ripple          | [SVG](../examples/patterns/Waves.svg) · [PNG](../examples/patterns/Waves.png) · [JSON](../examples/patterns/Waves.json)       |
| Rings   | Solar echo  | Ripples, melt, glow, sweep and origin                             | [SVG](../examples/patterns/Rings.svg) · [PNG](../examples/patterns/Rings.png) · [JSON](../examples/patterns/Rings.json)       |
| Pixel   | Daybreak    | Grid size, steps, weave strength and three pixel styles           | [SVG](../examples/patterns/Pixel.svg) · [PNG](../examples/patterns/Pixel.png) · [JSON](../examples/patterns/Pixel.json)       |
| Blocks  | Paper stack | Steps, width, height, zoom, angle, focus and origin               | [SVG](../examples/patterns/Blocks.svg) · [PNG](../examples/patterns/Blocks.png) · [JSON](../examples/patterns/Blocks.json)    |
| Beehive | Amber       | Cell size, spacing, faceted, flat or inset cells, contrast        | [SVG](../examples/patterns/Beehive.svg) · [PNG](../examples/patterns/Beehive.png) · [JSON](../examples/patterns/Beehive.json) |
| Balls   | Bubblegum   | Count across, spacing, gloss, satin or glass shading, light angle | [SVG](../examples/patterns/Balls.svg) · [PNG](../examples/patterns/Balls.png) · [JSON](../examples/patterns/Balls.json)       |

Motion uses the eight-second playhead with speed controls from 0.1× to 3×. Choosing a design type preserves the user's palette. A named preset sets the palette and geometry and keeps the chosen frame. Each SVG captures the selected time. It contains individual paths, circles, rectangles and gradients with local references. Use PNG for pixel-exact texture. Optional SVG filters approximate soften and grain, which can render differently across viewers.

## Before and after

The approved Phase 6 screenshots show Aurora. Phase 7 shows Prism, Bubblegum, the movable Solar echo origin, fullscreen and the export dialog.

| Viewport             | Phase 6                                      | Phase 7                                                                                | Origin and preview                                                                                  | Output                                       |
| -------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Desktop · 1440 × 900 | [Before](review/phase-06/desktop-studio.png) | [Light](review/phase-07/desktop-studio.png) · [Dark](review/phase-07/desktop-dark.png) | [Origin](review/phase-07/desktop-origin.png) · [Fullscreen](review/phase-07/desktop-fullscreen.png) | [Export](review/phase-07/desktop-export.png) |
| Tablet · 768 × 1024  | [Before](review/phase-06/tablet-studio.png)  | [Light](review/phase-07/tablet-studio.png) · [Dark](review/phase-07/tablet-dark.png)   | [Origin](review/phase-07/tablet-origin.png) · [Fullscreen](review/phase-07/tablet-fullscreen.png)   | [Export](review/phase-07/tablet-export.png)  |
| Phone · 390 × 844    | [Before](review/phase-06/phone-studio.png)   | [Light](review/phase-07/phone-studio.png) · [Dark](review/phase-07/phone-dark.png)     | [Origin](review/phase-07/phone-origin.png) · [Fullscreen](review/phase-07/phone-fullscreen.png)     | [Export](review/phase-07/phone-export.png)   |

Compare all nine presets in [square](review/phase-07/square.png), [portrait](review/phase-07/portrait.png) and [landscape](review/phase-07/wide.png). The sheets follow the order in the preset table. The cell pattern extends past the frame for edge coverage. Spheres use a single radius and a whole number of rows fitted to the frame. Bar gaps, spacing between cells and the cropping of large ripples are intentional.

## How the implementation works

- `src/patterns/settings.ts` registers the nine style names, original palettes, control bounds, origin defaults, playback flags and validation. New version 4 designs store pattern-specific values with the playhead and speed. Earlier document versions still load. No database upgrade is required.
- `src/patterns/geometry.ts` describes geometry in a 1000-unit-wide viewBox, preserving the frame ratio. It builds cubic curves, rectangles, hexagons and circles with flat, linear or radial fills. The same shape list goes to the Canvas and SVG writers in `src/patterns/render.ts`. No browser graphics extension is needed for geometric styles.
- `src/editor/design.ts`, `renderer.ts`, `Frame.tsx`, `GradientCanvas.tsx`, `useEditor.ts` and `src/projects/database.ts` keep document identity, artwork comparison, preview, saved thumbnail and export frame in sync. `src/fields/clock.ts`, `Live.tsx`, `Timeline.tsx` and `src/studio/Studio.tsx` share timing between fields and patterns.
- `src/editor/Controls.tsx` and `Transfer.tsx` add the style filters, preset controls and SVG download. `src/assets/patterns/`, `src/styles/patterns.css`, `src/main.tsx`, `src/Sections.tsx` and `index.html` cover thumbnails, responsive layouts and help.
- `src/patterns/patterns.test.ts` and `tests/e2e/patterns.spec.ts` exercise the geometry and user workflows. The example, foundation and Studio tests cover the larger catalogue. The package files, formatting exclusions, README, phase notes, feature matrix and asset register were updated. No dependency was added.

## Verification

- The starting ZIP matched the approved Phase 6 source and production build across all 245 entries. The baseline passed 77 unit tests and 141 browser tests.
- The clean installation passed **113 unit tests and 159 browser tests** for a total of 272. Each viewport ran 53 browser cases. The suite included formatting, typed lint, strict TypeScript, the production build and a smoke test under `/examples/chromafold-editor/`. Rebuilding `dist/` reproduced the packaged files.
- Across 47,822,400 pixels in [27 comparisons](review/phase-07/comparisons.json), Studio, the export canvas and the decoded PNG agreed in every RGBA channel. Each CSS declaration embedded the corresponding PNG. No output had missing alpha coverage. After rasterizing the SVGs, the largest mean absolute RGB error for any preset and ratio was 0.0005 on a 0–255 scale.
- [Control-limit records](review/phase-07/restore.json) include min/max settings and canvas hashes before reload, after draft recovery and after opening the named project. Every hash matched. The origin controls also reached 0% and 100%, then moved horizontally by keyboard to 90%.
- All nine imported JSON files reproduced the matching PNG bytes. [The reimport report](review/phase-07/reimport.json) includes SHA-256 digests. A separate browser check selected and recoloured one of the 13 paths in the Waves SVG. Resizing the SVG from 270 to 2160 pixels multiplied both path dimensions by eight while keeping the original path coordinates.
- Unit checks confirmed matching geometry at full and quarter resolution for three ratios and both ends of the control ranges. Six loops returned to their first frame at 8 seconds. The three static styles were identical at different times. Direction reversal in Columns was tested mid-cycle because both directions meet at time zero.
- Browser checks exercised the offline examples, reduced motion, playback without WebGL2, switching to a pattern after a WebGL error, and opening a shared Rings design in a clean profile. Switching live quality between 50% and 100% preserved the full paused frame.

Run [the verification commands](../README.md#verify-changes) to repeat the tests. The review used headless Chromium 158 on Linux with emulated tablet and phone viewports. Physical devices, Safari, Firefox, screen readers, third-party vector editor compatibility and a live GitHub Pages deployment have not been verified. The artwork and algorithms are original. Exact visual parity with the reference is unverified.

## Save reliability

Two desktop saves exceeded the five-second test limit during the first parallel run. While testing 24 saves of Linear and Blocks projects, the old thumbnail callback took up to 2,811 ms. Database commits in that run took at most 14 ms. Because thumbnails have a maximum dimension of 400 pixels, the new save path encodes this small PNG directly before opening the transaction. Full-size PNG downloads keep their asynchronous encoder.

The new encoding call took 5–17 ms across a second set of 24 saves on the same host. This comparison covers PNG encoding only, and browser load varies. The storage rollback test passed three isolated repeats. The full suite passed with two parallel workers and the original assertion timeout. A regression test also saves and decodes a portrait thumbnail while asynchronous image callbacks are blocked.

## Approval

- [x] Inspect nine designs at 1:1, 9:16 and 16:9, including circles, joins and frame edges.
- [x] Check control limits and verify all nine saved designs after reopening.
- [x] Supply editable vectors and verify scale independence.
- [ ] Maintainer approves Phase 7.
- [ ] Maintainer authorizes Phase 8.
