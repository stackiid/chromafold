# Phase 3 review · First usable gradient editor

**0.3.0 was approved on 14 December 2026.** This build covers three of the 33 styles in the [comparison matrix](style-matrix.csv). The next handoff is [Phase 4](PHASE-04.md). No site has been published.

## Inspect the exports first

Extract the whole project and double-click [examples/index.html](../examples/index.html). This standalone page works offline. Compare each gradient in CSS with its exported PNG, then load any JSON file into Studio. [See the comparison page](review/phase-03/examples.png).

| Composition | Geometry                                                  | Web styles                    | Image                                     | Editable design                 |
| ----------- | --------------------------------------------------------- | ----------------------------- | ----------------------------------------- | ------------------------------- |
| Linear      | 127°                                                      | [CSS](../examples/linear.css) | [1080 × 1080 PNG](../examples/linear.png) | [JSON](../examples/linear.json) |
| Radial      | Circle centred at 30% × 40%, reaching the farthest corner | [CSS](../examples/radial.css) | [1080 × 1080 PNG](../examples/radial.png) | [JSON](../examples/radial.json) |
| Conic       | Clockwise from 90° at 30% × 40%                           | [CSS](../examples/conic.css)  | [1080 × 1080 PNG](../examples/conic.png)  | [JSON](../examples/conic.json)  |

All three examples use `#FFDB89` at 0%, `#FB5278` at 50% and `#4533CA` at 100%. The PNG and JSON files are actual downloads from the editor. Each CSS file wraps the copied declaration in a class selector for use on the example page.

## Before and after

| Viewport             | Approved Phase 2                                                                      | Linear                                                                                | Other types                                                                               | Export                                       |
| -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------- |
| Desktop · 1440 × 900 | [Light](review/phase-02/desktop-light.png) · [Dark](review/phase-02/desktop-dark.png) | [Light](review/phase-03/desktop-light.png) · [Dark](review/phase-03/desktop-dark.png) | [Radial](review/phase-03/desktop-radial.png) · [Conic](review/phase-03/desktop-conic.png) | [Dialog](review/phase-03/desktop-export.png) |
| Tablet · 768 × 1024  | [Light](review/phase-02/tablet-light.png) · [Dark](review/phase-02/tablet-dark.png)   | [Light](review/phase-03/tablet-light.png) · [Dark](review/phase-03/tablet-dark.png)   | [Radial](review/phase-03/tablet-radial.png) · [Conic](review/phase-03/tablet-conic.png)   | [Dialog](review/phase-03/tablet-export.png)  |
| Phone · 390 × 844    | [Light](review/phase-02/phone-light.png) · [Dark](review/phase-02/phone-dark.png)     | [Light](review/phase-03/phone-light.png) · [Dark](review/phase-03/phone-dark.png)     | [Radial](review/phase-03/phone-radial.png) · [Conic](review/phase-03/phone-conic.png)     | [Dialog](review/phase-03/phone-export.png)   |

## Manual review

1. [Run the editor](../README.md#start-locally). Remove stop 3 from Afterglow. Observe the remaining stops at 0%, 34% and 100%. Move the middle handle to 56% in one drag. Undo once and the middle stop should return to 34%. Redo once and it should return to 56%. The outer stops should stay unchanged.
2. Click a tag to focus its hex field. Try `#26F`, then Enter. It expands to `#2266FF`. Try a percentage or move the focused handle with the arrow keys. Shift moves by 10 percentage points.
3. Switch to **Radial**, drag the origin, then choose **Conic**. Change the angle. Try hiding tags or opening fullscreen. Use **Samples** to check the old artwork and **Back to editor** to resume the same design.
4. Use **Copy CSS**. Paste the declaration inside a CSS rule for an element with nonzero width and height. If clipboard access fails, copy the selected text from the dialog. The CSS follows the size of its element.
5. Open **Export**, compare its square preview with the downloaded PNG and download the JSON. Refresh, open **Import JSON** and choose that file. Compare the restored settings and download again. Undo also reverses an import.

## Implementation and scope

- `src/editor/design.ts` defines version 1, persistent document, layer and stop IDs, a seed, a fixed square frame, a typed gradient reference, a style, angle and normalized origin and positions. The seed is reserved for later procedural rendering. The current gradients are deterministic. JSON validates the schema, unique stop IDs, references, geometry, hex values and a 32 KB file limit before changing the document.
- `src/editor/renderer.ts` and `GradientCanvas.tsx` provide one scene interface with explicit width, height and time. The three static renderers build Canvas 2D paint and CSS from the same stops. Linear projects the box onto the gradient direction. Radial uses the farthest corner. Conic aligns Canvas angles to CSS and preserves the wrap between different endpoint colours.
- `src/editor/history.ts` and `useEditor.ts` store up to 100 completed edits in memory. Pointer gestures produce a single history entry. Selection, sample titles, navigation, theme, history and playback time stay outside the saved design.
- `src/editor/Controls.tsx`, `Guides.tsx`, `Actions.tsx` and `Transfer.tsx` add colour and geometry inputs, draggable handles, history controls, clipboard fallback, downloads and file or text import. The Studio, section views, page metadata, CSS and package version were updated. There are no new runtime dependencies.
- `src/editor/design.test.ts` and `tests/e2e/` cover document validation, rendering, history, user interaction, file round trips and offline examples. The README, roadmap, asset register, matrix and review captures document the result.

### Current limits

The editor supports 2–8 opaque sRGB colours, integer degrees and whole-percent positions. Stops stay ordered with a one-point minimum separation. Add stop places a colour in the largest interval. A palette has four colours, so applying one to a different number of stops replaces that set. Undo restores it.

The Studio and fullscreen previews fit their containers. PNG renders the same design for a 1080 × 1080 square. Compare it with the square in Export or CSS on a square element. The sample title and guides are excluded. Local history disappears on reload. Save JSON to keep a design. The six Phase 2 samples remain separate from the three editable gradient types.

## Verification

| Check                                                                         | Result                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved Phase 2 before changes                                               | 17 unit and 36 browser tests passed                                                                                                                                                                                                                                                             |
| Fresh install, formatting, typed lint, strict TypeScript and production build | Passed                                                                                                                                                                                                                                                                                          |
| Unit tests                                                                    | 43 passed                                                                                                                                                                                                                                                                                       |
| Chromium browser tests                                                        | 69 passed across desktop, tablet and phone profiles                                                                                                                                                                                                                                             |
| Layout                                                                        | Primary profiles plus 17 other sizes, including 320 × 568 and 568 × 320                                                                                                                                                                                                                         |
| Clipboard and files                                                           | Granted and unavailable clipboard, downloaded PNG and JSON, pasted JSON, invalid and oversized input, import undo and redo                                                                                                                                                                      |
| Rendering                                                                     | For each style the browser decoded the PNG and compared 2,679 sampled pixels to CSS on a blank page. The largest observed per-channel difference was 1 out of 255. Additional checks covered the linear endpoints and midpoint, radial origin and far corner, and both sides of the conic seam. |
| Live preview                                                                  | CSS and the canvas were compared at the actual rectangular preview dimensions in each profile. All sampled channels were within one level.                                                                                                                                                      |
| Reopening                                                                     | Each downloaded JSON was imported in a fresh page. The resulting CSS matched exactly and the resulting PNG was byte-identical to the first download.                                                                                                                                            |

Follow the [verification instructions](../README.md#verify-changes) to repeat the checks. Tests use headless Chromium 158 on Linux with Node.js 24 and npm 11. Playwright used the local executable override. Mobile and tablet layouts were emulated. Physical devices, native OS picker dialogs, screen readers, Firefox, Safari, hosted GitHub Actions and live GitHub Pages remain untested.

## Approval

- [x] Create and edit a three-stop gradient, then undo and redo one drag without moving the other stops.
- [x] Verify downloaded PNG dimensions and colour placement, and compare pasted CSS with the preview.
- [x] Reopen exported JSON and compare all three fixed designs.
- [x] Maintainer approves Phase 3.
- [x] Maintainer authorizes Phase 4.
