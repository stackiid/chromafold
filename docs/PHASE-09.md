# Phase 9 review · Scenes and the full catalogue

**Chromafold 0.9.0 is ready for review.** Phase 8 was approved on 14 December 2026. Studio has 33 free renderers, including seven additions. Phase 10 awaits approval. No deployment was made.

[Open the offline catalogue](../examples/catalogue/index.html) · [View all 33 test results](catalogue-coverage.csv) · [Square contact sheet](review/phase-09/square.png) · [Widescreen contact sheet](review/phase-09/wide.png)

## Review in three minutes

1. Extract the ZIP and open `examples/catalogue/index.html`. Toggle 1:1 and 16:9. Select a style to see its original preset and saved edit side by side. Try downloading the edited PNG or JSON. All assets are local.
2. [Start Studio](../README.md#start-locally) and choose **Scenes → Mist → Peach valley**. Pause and try Fog or Peak height. Enter a new seed and press Enter. Open a saved copy to recover its landscape.
3. In **Originals**, choose **Slipstream → Tidal silk** and play the animation. Change Direction while playing. Both directions start at the same frame. Pause, choose a locked frame and export the still.
4. Choose **Popular → Skyline** to keep the current colours. Select **Blue hour city** to use the original palette. Press **Surprise** to load another style and preset. Undo restores the artwork and the frame ratio stays fixed.

## The seven additions

| Style      | Original preset                                      | How it works                                                                            | Playback |
| ---------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- | -------- |
| Forms      | [Petal press](../examples/catalogue/Forms.json)      | Build stacked paper silhouettes with independent edge blur and backdrop colour.         | Still    |
| Glint      | [Wish dust](../examples/catalogue/Glint.json)        | Scatter seeded stars across a luminous dust band. Adjust the rays, density and twinkle. | 8 s loop |
| Mist       | [Peach valley](../examples/catalogue/Mist.json)      | Shade overlapping mountain profiles and drift fog between ridges.                       | 8 s loop |
| Skyline    | [Blue hour city](../examples/catalogue/Skyline.json) | Generate rooflines, window patterns and broken reflections on the water.                | Still    |
| Beacon     | [Threshold](../examples/catalogue/Beacon.json)       | Shape light through four apertures with a tapered reflection.                           | 8 s loop |
| Slipstream | [Tidal silk](../examples/catalogue/Slipstream.json)  | Bend continuous colour bands and change their seams, shading and direction.             | 8 s loop |
| Impasto    | [Citrus grove](../examples/catalogue/Impasto.json)   | Layer bristle marks, broken edges, pigment and canvas grain.                            | Still    |

The JSON links above contain the reviewed edits. Use the named preset in Studio to reset a style. The three independent alternatives are Beacon for Rang, Slipstream for Melt and Impasto for Kasane. All 33 styles work without an account, payment, hosted database or export tracking. The [reference matrix](style-matrix.csv) retains the comparison labels.

## Visual review

| View    | Phase 8                                      | Phase 9                                      | More views                                                                                          |
| ------- | -------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Desktop | [Before](review/phase-08/desktop-studio.png) | [Scenes](review/phase-09/desktop-studio.png) | [Popular](review/phase-09/desktop-popular.png) · [Originals](review/phase-09/desktop-originals.png) |
| Tablet  | [Before](review/phase-08/tablet-studio.png)  | [Scenes](review/phase-09/tablet-studio.png)  | [All](review/phase-09/tablet-all.png) · [Dark theme](review/phase-09/tablet-dark.png)               |
| Phone   | [Before](review/phase-08/phone-studio.png)   | [Scenes](review/phase-09/phone-studio.png)   | [Popular](review/phase-09/phone-popular.png) · [Dark theme](review/phase-09/phone-dark.png)         |

![All 33 original presets at 16:9](review/phase-09/wide.png)

The [square sheet](review/phase-09/square.png) and the widescreen sheet use the default presets at zero seconds. They were reduced from locked 1080 × 1080 and 1920 × 1080 Studio frames. In both sheets, the sun and ridge lines in Mist stay in view, Skyline retains its waterline, and the light aperture in Beacon remains visible. The other presets keep the same colour order while the frame changes. Open the [comparison view](review/phase-09/inspect.png) for an example of the original beside an edit. The saved edits are square in both gallery views.

## Test evidence

**187 unit tests and 192 browser tests passed** for 379 checks. The browser run used a clean install and a production build mounted at `/examples/chromafold-editor/`. The 64 cases passed on all three profiles across the initial run and targeted reruns. The first run passed 191 of 192 cases. At 640 × 360 a 234.39 px inspector left the Watercolors label too wide for its tile. The [corrected landscape layout](review/phase-09/landscape.png) uses three columns. All nine rerun cases for layout, pointer access and category navigation passed, including the original 17 viewport sizes. Formatting, lint, strict TypeScript and the root build also passed. The separate 33-style review below is additional evidence. The earlier sample exports for mesh, fields, patterns and materials still matched their expected bytes.

The starting archive matched all 429 approved Phase 8 files, including its production build. The baseline check passed 138 unit tests. Its recorded browser results covered 180 cases, all included again in the Phase 9 regression run.

- **Catalogue count** — Four Basic styles, seven Fields, nine Patterns, six Materials, four Scenes and three Originals total 33. All and Popular are views of these same entries. The unit suite verifies unique renderer names, distinct shader sources, preset settings, capabilities and document round trips.
- **All 33 workflows** — Each row in the [coverage matrix](catalogue-coverage.csv) comes from a separate fresh Chromium profile. The review loaded a named preset, verified its four colours, changed one numeric control, checked that pixels changed, saved a named copy, switched styles and reopened it. All 33 restored the edited frame and control value. Both preview canvases matched the decoded PNG pixel for pixel. [Checksums and parameters](review/phase-09/checks.json)
- **Imports and shares** — Importing all 33 edited JSON files reproduced their respective PNGs byte for byte. Each of the seven new share links also reproduced its edited export in a fresh browser profile. The checks recorded no external HTTP origins. [Results](review/phase-09/reimport.json)
- **Scene controls** — Each of the 54 style controls changed the rendered pixels in a 280 × 200 render comparison. Angular samples used 0° and 67° because 360° is a full turn. Moving scenes were sampled at 1.36 s to exercise direction. Seed variation, static versus moving frames, full loop boundaries and opaque portrait rendering at 216 × 384 were checked separately. [Parameter readings](review/phase-09/parameters.json)
- **Offline access** — Both ratios loaded all 33 images from disk. The eight filters returned the expected counts, all 33 comparison dialogs opened, and all PNG and JSON links matched their rows. No network requests occurred. [Offline checks](review/phase-09/offline.json)

Run `npm run check`, then `npm run test:e2e` for the build and browser checks. With Chromium installed and the root build in `dist/`, run `npm run review:catalogue` to reproduce the complete save, reopen and still-export review. Its output is in `test-results/catalogue/`. See [setup and verification](../README.md#verify-changes).

## Changed files

- `src/scenes/` adds seven original GLSL renderers. `src/assets/scenes/` contains seven locally rendered thumbnails. [Asset register](ASSETS.md)
- `src/catalogue/catalogue.ts` defines the category membership, preset loaders, motion and export metadata and Surprise selection. `StylePicker.tsx` and `src/styles/catalogue.css` supply the responsive picker. Studio keeps the current palette when a style tile is selected.
- `src/materials/settings.ts` extends the version 5 settings with strict control ranges. `src/editor/design.ts`, `renderer.ts`, `Controls.tsx`, `src/fields/gpu.ts` and `src/patterns/settings.ts` connect validation, render dispatch, seed editing and timing. Existing document formats remain readable.
- `src/Sections.tsx`, `src/main.tsx`, `index.html` and the package files update the interface, release notes, entry point, version and scripts. No new dependency was added.
- `src/catalogue/catalogue.test.ts`, `tests/e2e/catalogue.spec.ts` and `scripts/review-catalogue.mjs` add tests and a reproducible export review. The foundation and navigation checks reflect the new style and release counts. The README, roadmap, comparison tables, examples and this review document the release.

## Boundaries

- All 33 support still PNG, CSS and editable JSON. Plain linear, radial and conic styles use native CSS. Textured and other effects use a PNG embedded in CSS. The nine geometric patterns and Prism support native SVG. Nineteen styles animate in Studio. Still exports capture the paused frame.
- Nineteen renderers require WebGL2, including all seven new ones. Fourteen run on Canvas 2D. Surprise excludes WebGL2 styles when no context is available. The silhouettes use procedural distance masks, so Forms exports a raster still. The free alternatives use original geometry and shading. Exact visual parity with the reference is unverified.
- The checks used headless Chromium on Linux with software WebGL and emulated tablet and phone viewports. Physical devices, Firefox, Safari, vendor-specific GPU behaviour and a public GitHub Pages deployment remain untested.

## Approval

- [x] Count 33 distinct styles and verify Popular as shortcuts.
- [x] Verify all 33 presets, edits, saves, reopens and still exports in the matrix.
- [x] Inspect both aspect ratios and check unrestricted local access.
- [ ] Maintainer approves Phase 9.
- [ ] Maintainer authorizes Phase 10.
