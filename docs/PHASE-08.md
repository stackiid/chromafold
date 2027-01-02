# Phase 8 review · Materials, lighting and layered shapes

**Chromafold 0.8.0 is ready for review.** Phase 7 was approved on 14 December 2026. Studio now supports 26 of the [33 planned styles](style-matrix.csv). Phase 9 awaits approval. Nothing was deployed.

[Open the offline comparison sheet](../examples/materials/index.html) after extraction. It includes six presets, 12 control changes and real downloads. Each row shows the same frame at zero seconds. Each change starts from the original settings.

| Studio  | Approved Phase 7                             | Phase 8                                     | More views                                                                                           |
| ------- | -------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Desktop | [Before](review/phase-07/desktop-studio.png) | [After](review/phase-08/desktop-studio.png) | [Path controls](review/phase-08/desktop-path.png) · [Shape stack](review/phase-08/desktop-shape.png) |
| Tablet  | [Before](review/phase-07/tablet-studio.png)  | [After](review/phase-08/tablet-studio.png)  | [Dark theme](review/phase-08/tablet-dark.png) · [Export](review/phase-08/tablet-export.png)          |
| Phone   | [Before](review/phase-07/phone-studio.png)   | [After](review/phase-08/phone-studio.png)   | [Path controls](review/phase-08/phone-path.png) · [Shape stack](review/phase-08/phone-shape.png)     |

## Review in three minutes

1. [Start Studio](../README.md#start-locally). Choose **Materials → Silk → Mulberry**. Lock the frame at 1:1, pause and rotate **Light angle**. Undo to recover the highlights. Try **Glassy → Polar lens** and increase Frost.
2. Select **Watercolors → Salt garden**, enter `367134` under Seed and press Enter. Save and reopen from Saved. Compare with [the exported wash](../examples/materials/Watercolors-edit.png).
3. Select **Lines → Loop studio**. Drag a diamond to change the curve, type `THREAD 08` and press Enter. Move Path 3 backward. Compare with [the edited paths](../examples/materials/Lines-edit.png). Try the stack arrows and centre handle in **Glow → After hours**.
4. Select **Prism → Spectrum**. Pause at a different time, then export [editable SVG](../examples/materials/Prism.svg) or PNG. **Materials → Prism** is the new renderer. The earlier **Patterns → Columns** preset also uses the name Prism.

## Control comparisons

![Six presets and twelve changes](review/phase-08/controls.png)

| Style       | What to look for                                                                | Full export                                  | Reopen in Studio                                      |
| ----------- | ------------------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------- |
| Silk        | Reducing Depth flattens the folds. The light angle moves the sheen.             | [PNG](../examples/materials/Silk.png)        | [Mulberry](../examples/materials/Silk.json)           |
| Watercolors | Wetness spreads the pigment. The Dry edges control darkens wash boundaries.     | [PNG](../examples/materials/Watercolors.png) | [Salt garden](../examples/materials/Watercolors.json) |
| Prism       | Strip count changes facet width. Blend changes the transitions between colours. | [PNG](../examples/materials/Prism.png)       | [Spectrum](../examples/materials/Prism.json)          |
| Lines       | Removing taper rounds the ends. Curl bends the inner section of each path.      | [PNG](../examples/materials/Lines.png)       | [Loop studio](../examples/materials/Lines.json)       |
| Glow        | Edge glow illuminates the outline. Diffusion softens its boundary.              | [PNG](../examples/materials/Glow.png)        | [After hours](../examples/materials/Glow.json)        |
| Glassy      | Frost scatters light. Refraction bends colour near tile edges.                  | [PNG](../examples/materials/Glassy.png)      | [Polar lens](../examples/materials/Glassy.json)       |

The three animated preset downloads use a paused frame at 1.65 s. The other presets are static. The comparison sheet uses 400 × 400 samples of the 1080 × 1080 Studio canvas. The tests computed checksums from the full-size RGBA data before the change, after the change and after Undo. [All 12 changes](review/phase-08/controls.json) produced distinct results from their starting frames, and each Undo recovered the original checksum.

## Implementation and changed files

- `src/materials/` contains the six preset definitions, five WebGL2 fragment shaders, cubic sampling, block lettering, validation, draggable handles and layer controls. `src/assets/materials/` contains six original WebP renders. [Asset register](ASSETS.md)
- `src/editor/Controls.tsx`, `Inputs.tsx`, `Frame.tsx`, `useEditor.ts`, `src/studio/Studio.tsx` and `src/styles/materials.css` integrate the new category, numeric fields and keyboard editing. While editing paths and shapes, the colour tags give way to handles. The stop rail stays available.
- `src/editor/design.ts`, `renderer.ts` and `Transfer.tsx` handle version 5, rendering, exports and project identity. Material documents store the seed, parameters, playback time and ordered layers. Older formats remain readable. Choosing a previous style preserves the palette and drops incompatible material settings.
- `src/fields/Live.tsx`, `clock.ts` and `gpu.ts` handle graphics availability, preview quality, playhead and reusable canvases. `src/patterns/geometry.ts`, `settings.ts` and `render.ts` share Prism geometry between Canvas 2D and SVG.
- `src/Sections.tsx`, `src/main.tsx`, `index.html`, package metadata, documentation and the style matrix now reflect Phase 8. `src/materials/materials.test.ts` and `tests/e2e/materials.spec.ts` exercise the feature. Existing navigation and foundation checks reflect eight release entries and 26 styles. No dependency was added.

## Verification

The approved Phase 7 baseline passed 113 unit tests and 159 browser tests before changes. The Phase 8 build passed **138 unit tests and 180 browser tests**, a total of 318. No deployment step ran.

A fresh extraction passed `npm ci --prefer-offline`, `npm run check` and the production browser tests under `/examples/chromafold-editor/`. The desktop and tablet runs each completed 60 cases. An interruption during the phone run prompted a complete repeat of that viewport, which passed all 60. Counts exclude the interrupted phone run. The 21 material browser cases are included in these totals. The regenerated `dist/` matched the packaged build byte for byte. Earlier mesh, field and geometric exports still matched their reference files.

See [verification commands](../README.md#verify-changes) for local reproduction. The final packaging step added the review summary and its supporting images and measurements to the tested code.

| Check              | Observed outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Export fidelity    | [Six comparisons](review/phase-08/comparisons.json) found zero differing pixels between Studio, the export preview and decoded PNGs. The embedded CSS contained the same PNG.                                                                                                                                                                                                                                                                                                                                |
| Project recovery   | [The seeded wash and both stacks](review/phase-08/restore.json) produced matching checksums after reload and after reopening a saved copy. The stack order remained 1, 3, 2. [Reordered Glow](../examples/materials/Glow-edit.json)                                                                                                                                                                                                                                                                          |
| Import and sharing | [Six presets and three revisions](review/phase-08/reimport.json) rendered byte-identical PNGs after JSON import. A shared Lines design in a fresh browser profile matched the edited export. Mouse drags on a curve and a glow centre each undid in one step. All three moving materials played and reopened in fullscreen at the paused time.                                                                                                                                                               |
| Vector geometry    | The Prism SVG contained 60 editable paths. One path was recoloured and scaled eightfold with unchanged geometry. At 1080 × 1080, the SVG had no transparent pixels and a mean absolute RGB difference of 0.00001 per channel against the PNG on a 0–255 scale.                                                                                                                                                                                                                                               |
| Rapid switching    | [Desktop](review/phase-08/desktop-stress.json) cycled through all six styles five times. [Tablet](review/phase-08/tablet-stress.json) and [phone](review/phase-08/phone-stress.json) each ran two cycles. Image checksums repeated with no stale frames, WebGL errors or lost contexts. Per run, one live WebGL2 context and five programs remained stable after the first cycle. No application textures, buffers or framebuffers were allocated in that test. These counters do not measure driver memory. |
| Limited hardware   | With two logical processors simulated, Auto limited the moving Glassy preview to [460 px on desktop](review/phase-08/desktop-quality.json), [460 px on tablet](review/phase-08/tablet-quality.json) and [362 px on phone](review/phase-08/phone-quality.json). All three paused and exported at [1920 × 1080](../examples/materials/Glassy-wide.png) with Refraction at 100%. Prism also ran with WebGL2 disabled.                                                                                           |

## Boundaries

- Five materials require WebGL2. Prism and the earlier basic and geometric styles run without it. A locked frame matches export framing. Fit fills the workspace and downloads a square.
- Each Lines or Glow composition supports one to four layers. Each path has two endpoints and two control points. Optional tube lettering accepts up to 16 characters from the original block alphabet, including uppercase A–Z, digits, spaces, periods and hyphens. The label follows the path. Tight curls can distort letters.
- The three loops span eight seconds. Auto limits moving or dragging previews and reduces sampling on constrained devices. PNG, embedded CSS and SVG capture a still frame. Prism is the only new style with native SVG.
- The artwork and algorithms are original. Exact visual parity with the reference has not been established. Verification used headless Chromium 158 on Linux with software WebGL and emulated tablet and phone viewports. Physical devices, Safari, Firefox, third-party vector editors, graphics driver memory and a live GitHub Pages deployment remain untested.

## Approval

- [x] Compare two controls per style and verify Undo.
- [x] Save and reopen a seeded wash and reordered layers, then compare exports.
- [x] Check rapid switching, errors and graphics resource counts.
- [ ] Maintainer approves Phase 8.
- [ ] Maintainer authorizes Phase 9.
