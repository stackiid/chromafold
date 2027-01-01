# Phase 4 review · Colour tools, mesh and framing

**Chromafold 0.4.0 was approved on 14 December 2026.** The maintainer approved Phase 3 on 14 December 2026. Four of the [33 planned styles](style-matrix.csv) are editable. See [the Phase 5 handoff](PHASE-05.md). Nothing has been published.

## Review the result

[Open the offline comparison](../examples/index.html) in the extracted project to see the three Solstice gradients and the Afterglow mesh. The page works without installing dependencies. [View a screenshot](review/phase-04/examples.png).

| Afterglow portrait                     | What to inspect                                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [PNG](../examples/mesh-portrait.png)   | 1080 × 1920 pixels with no tags, rings, dividers or interface elements                                     |
| [CSS](../examples/mesh-portrait.css)   | The copied declaration inside `.afterglow-mesh` with an aspect ratio of 9:16                               |
| [JSON](../examples/mesh-portrait.json) | Reopen with **Import JSON**. The four weights are 25%, 35%, 15% and 25%. Softening is 28% and grain is 4%. |

### Before and after

| Viewport   | Phase 3                                      | Phase 4 Mesh                                                                         | Tools                                                                                         | Locked frame                                 |
| ---------- | -------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1440 × 900 | [Desktop](review/phase-03/desktop-light.png) | [Light](review/phase-04/desktop-mesh.png) · [Dark](review/phase-04/desktop-dark.png) | [Picker](review/phase-04/desktop-picker.png) · [Palette](review/phase-04/desktop-palette.png) | [9:16](review/phase-04/desktop-portrait.png) |
| 768 × 1024 | [Tablet](review/phase-03/tablet-light.png)   | [Light](review/phase-04/tablet-mesh.png) · [Dark](review/phase-04/tablet-dark.png)   | [Picker](review/phase-04/tablet-picker.png) · [Palette](review/phase-04/tablet-palette.png)   | [9:16](review/phase-04/tablet-portrait.png)  |
| 390 × 844  | [Phone](review/phase-03/phone-light.png)     | [Light](review/phase-04/phone-mesh.png) · [Dark](review/phase-04/phone-dark.png)     | [Picker](review/phase-04/phone-picker.png) · [Palette](review/phase-04/phone-palette.png)     | [9:16](review/phase-04/phone-portrait.png)   |

### Five-minute walkthrough

1. [Run the editor](../README.md#start-locally) and choose **Mesh** in Studio. Choose the third ring. Open **Palette**, filter by **Blue**, sort by **Lightness** and search for `Cobalt`. Verify the target is stop 3. Click the result. Only stop 3 should change to `#2557DA`.
2. Focus the grip on row 3, press Up and check row 2. Press Ctrl+Z or ⌘Z to put Cobalt back. You can also drag a grip between rows. Click a colour chip and change the hue or hex. Escape restores the previous colour. **Apply colour** groups the change into one undo step.
3. Drag the first ring. Its X and Y values change while the weights stay equal. Drag the first divider below the canvas and check that only the first two weights change. Try arrows and Shift+arrows on either control. **Reset mesh** beside Tide restores Ribbon and equal weights for four stops, keeping your colours.
4. Choose **Orbit**, open **Texture** and try softening and grain. Shuffle, undo, then shuffle again. The result should repeat. Switch to another gradient type and back to check the colours. **Reset gradient** in Colour presets restores the starting design.
5. Choose **9:16** from the **Fit** menu. Keep the tags on, open **Export**, then download PNG and JSON. Compare the image with the preview. Reload, import that JSON and export the image again. The result should match without guides.

## Output and compatibility

| Frame | Studio                                                                    | PNG dimensions |
| ----- | ------------------------------------------------------------------------- | -------------- |
| Fit   | Fills the available space. Check the square in Export before downloading. | 1080 × 1080    |
| 1:1   | Square                                                                    | 1080 × 1080    |
| 4:5   | Portrait                                                                  | 1080 × 1350    |
| 9:16  | Tall portrait                                                             | 1080 × 1920    |
| 16:9  | Landscape                                                                 | 1920 × 1080    |

- Locked frames render at export resolution when editing stops. A drag temporarily uses fewer pixels to keep the controls responsive. The mesh interpolates a curved colour field sampled at up to 480 pixels on its long edge, then applies seeded grain at output size.
- Plain linear, radial and conic designs produce native CSS gradients. Mesh, grain or softening use a PNG data URL in CSS. The portrait example is about 3.2 MiB of CSS. Keep the exported aspect ratio to avoid stretching. Referencing a separate PNG can reduce the stylesheet size.
- Version 2 JSON retains the design ID, colour IDs, mesh positions, weights, seed, texture settings and frame. Phase 3 version 1 files import with Fit, zero texture and an initial mesh layout. Keep the old file if you need to work with the earlier editor. Version 2 has no downgrade option.
- There are 2–8 opaque sRGB colours per design. Geometry uses whole percentages. Weights total 100% and measure influence, so a weight of 25% does not guarantee exactly one quarter of the visible area. Reordering moves colour IDs and colours together while positions and weights stay in place.
- A four-colour preset replaces the set when the stop count differs. Changing style preserves the colours. On small screens the active tag has priority. If two anchors overlap, select a row and change its X or Y field.
- The 126 named swatches and the mesh renderer are original to this project. The contrast badges compare a solid swatch with black or white text. Exact visual parity with the reference site has not been verified.
- Only the theme persists after reload. Save JSON to keep a design. The design identity is ready for use by a later favourites feature. Automatic saving, backups and sharing remain pending.

## Changed files

| Area                   | Files and changes                                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Design and geometry    | `src/editor/design.ts`, `geometry.ts` and `colour.ts` add versioned validation, migration, artwork identity, deterministic shuffling, frames, node positions, colour calculations and the catalogue. |
| Rendering and transfer | `src/editor/mesh.ts`, `renderer.ts`, `GradientCanvas.tsx`, `Transfer.tsx` and `Actions.tsx` implement interpolation, texture, full-resolution frames and CSS and file exports.                       |
| Editing                | `src/editor/Catalogue.tsx`, `Picker.tsx`, `Controls.tsx`, `Frame.tsx`, `Guides.tsx`, `Reorder.tsx` and `useDrag.ts` handle input, selection, dragging and keyboard controls.                         |
| Studio                 | `src/App.tsx`, `src/Sections.tsx`, `src/studio/Studio.tsx`, `src/studio/Inspector.tsx`, `src/main.tsx` and `src/styles/mesh.css` integrate the controls, responsive layout and help.                 |
| Verification           | `src/editor/design.test.ts`, `src/editor/mesh.test.ts` and the six specs in `tests/e2e/` cover both current and legacy designs.                                                                      |
| Package and review     | `package.json`, `package-lock.json`, `index.html`, `README.md`, `examples/`, the developer roadmap, feature matrix, asset list, phase notes and review captures. No new dependencies.                |

## Verification

Run [the full verification command](../README.md#verify-changes) to repeat these checks. The release test uses a clean installation from the ZIP and a separate production build under `/examples/chromafold-editor/`.

| Check            | Result                                                                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 3 baseline | 43 unit and 69 browser tests passed before development.                                                                                                                                                                          |
| Build            | Clean npm install, Prettier, typed ESLint, strict TypeScript and production build passed.                                                                                                                                        |
| Unit tests       | 54 passed, including colour uniqueness, search, sorting, contrast, HSV conversion, frame validation, seed replay, weights and identity.                                                                                          |
| Browser tests    | 90 passed across desktop, tablet and phone profiles. These include pointer and keyboard reordering, single-gesture undo, picker cancellation, filtering, style changes, native CSS, file validation and the offline page.        |
| Portrait         | For each profile the test compared every RGBA channel of the downloaded 1080 × 1920 PNG with both Studio and Export. Zero differences. CSS contained that PNG, and importing the JSON produced a byte-identical second download. |
| Included design  | Loading the included portrait JSON produced the same pixels as the supplied PNG in all three profiles.                                                                                                                           |
| Extra layouts    | Checked all four anchors of the example design for pointer access at 320 × 568, 390 × 844, 568 × 320, 640 × 360, 768 × 1024 and 1440 × 900.                                                                                      |

Tests ran in headless Chromium 158 on Linux with Node.js 24 and npm 11. Mobile profiles were emulated. Physical touch devices, assistive technology, native system picker dialogs, Firefox, Safari, hosted GitHub Actions and a live GitHub Pages deployment remain untested.

## Approval

- [x] Filter, search, apply, reorder and undo a colour using the keyboard.
- [x] Move anchors and adjust neighbouring weights independently, then reset.
- [x] Export and compare a guide-free 1080 × 1920 portrait.
- [x] Maintainer approves Phase 4.
- [x] Maintainer authorizes Phase 5.
