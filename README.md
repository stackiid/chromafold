# Chromafold

A free, open-source gradient editor for developers, built for static hosting.

**Phase 9 of 15 · All 33 styles are ready for review.** Phases 1–8 are approved. Edit gradients, save local projects, share links and export designs without an account or payment.

![Chromafold Studio showing Peach valley in Mist](docs/review/phase-09/desktop-studio.png)

[Phone preview](docs/review/phase-09/phone-studio.png) · [Phase 9 review](docs/PHASE-09.md) · [Feature comparison](docs/FEATURES.md) · [Implementation roadmap](docs/ROADMAP.md)

## Try the catalogue

[Browse all 33 styles offline](examples/catalogue/index.html) after extraction. Switch between square and wide presets, inspect each control change and download the edited PNG or JSON. [View the complete verification matrix](docs/catalogue-coverage.csv).

1. [Start Studio](#start-locally) and choose **Scenes → Mist → Peach valley**. Try Peak height and Fog. Edit Scene seed and press Enter to vary the mountains. Use **Glint** for a sparkle field, **Forms** for cutouts or **Skyline** for a waterfront.
2. Open **Originals** for **Beacon**, **Slipstream** and **Impasto**. Choose a style to keep your colours. Apply the named preset to reset its settings and load its palette. A locked frame preserves its ratio across styles.
3. Select **All** to see the 33 renderers in a scrollable grid. **Popular** links to nine of them. **Surprise** picks a different preset and respects WebGL2 availability. Undo restores the previous artwork.
4. All styles support PNG, CSS and editable JSON. A plain linear, radial or conic design produces native CSS. Other styles and textured gradients embed a still PNG. Ten styles also offer SVG. Fields, Scenes, Originals and five Materials require WebGL2. The 14 remaining styles use Canvas 2D.

## Explore the six materials

Open the [offline comparison sheet](examples/materials/index.html) after extraction for the six presets, 12 control changes and editable downloads. To edit a preset, [start the app](#start-locally) and choose **Studio → Materials**.

1. Select a style to keep your colours. Apply its named preset to load the original palette and settings. **Silk**, **Glassy** and **Prism** have an eight-second timeline. Pause on a locked frame for full detail.
2. In **Watercolors**, change the seed and wetness. Save and reopen to recreate the wash. In **Lines** or **Glow**, select a layer and drag the canvas handles. Arrow keys move by one percentage point, Shift by ten. Hide tags to hide guides.
3. Read the layer list from back to front. Use the arrows to restack, or add and remove paths and shapes. In **Lines**, press Enter to set a short tube label. The custom block alphabet supports A–Z, digits, spaces, hyphens and periods.
4. All six materials support PNG, embedded CSS and JSON. **Prism** also exports native SVG and uses Canvas 2D. The other five materials require WebGL2.

## Make a pattern

1. Select **Patterns** in Studio. Choosing a style keeps your current colours. Select its named preset to load a palette and reset the geometry.
2. Try **Columns → Prism** and change the spacing and refraction. Try **Rings** or **Blocks** to drag the origin. The arrow keys move it by 1%. Hold Shift for 10%.
3. Pause a loop, lock the frame and choose **Export → Download SVG**. The vector contains editable shapes and gradients. Use PNG for exact pixels, especially with grain or softening. Use JSON to reopen the controls in Chromafold.
4. Select **All** to return to the complete style list. These nine patterns use Canvas 2D and work without WebGL2.

[Open the offline pattern collection](examples/patterns/index.html) after extraction to browse 27 SVGs at three ratios and download nine square PNG and JSON pairs. Try [the editable Waves example](examples/patterns/Waves.svg) in a vector editor.

## Find a frame

1. Choose **Aurora** in Studio to keep your current colours. Click **North star** to try its original palette and lighting. Flow, Sky, Sunrise, Retro and iOS also loop. **Still** has a fixed composition.
2. Press Play if reduced motion is enabled. Move the timeline to pause or change the speed from 0.1× to 3×. Change the seed to vary the pattern. **Auto** adjusts resolution while playing. For a quieter preview, try 50%.
3. Select **1:1** or another locked frame. Pause to see the full export resolution. Save, share, copy CSS or export to capture the current frame. A reopened design starts paused. Field CSS embeds the still image.
4. Without WebGL2, choose **Use Linear** to continue with the same colours. Linear, Radial, Conic and Mesh run without WebGL2.

Open [the field samples](examples/fields/index.html) directly after extraction to try all seven PNG and JSON pairs and a [two-second motion test](docs/review/phase-06/flow-probe.mp4). The browser encoding experiment is for development. The editor's video export is scheduled for Phase 13.

## Save and share

- **Draft** — Studio writes completed edits to IndexedDB automatically. A reload restores your last committed draft. Unapplied input, undo history and view settings do not survive a reload. Your theme preference stays in localStorage.
- **Save** — Choose a name and select **Save to collection**. This creates a separate snapshot. Open **Saved** to reopen, duplicate, download or remove a project. Opening a project asks before replacing the working draft.
- **Backup** — Use **Export → Project backup** to attach reference images or download a .chromafold file. Reopen it from **Saved → Open backup**. Try [the portrait project](examples/afterglow.chromafold). Reference images travel with the file and stay off the canvas.
- **Share** — Copy an editable link. It includes the gradient settings and name. Attached files, preferences, history and saved projects stay local. A link opens a separate workspace with autosave off. Use **Save** to keep a copy, then **Back to draft** to resume your own work.
- **Storage limits** — Browser data is specific to the browser profile, site and app path. Clearing site data or closing private browsing can remove it. Keep separate backups. If a warning appears, download the current backup before reloading. If a different tab changed the draft, return to the newly saved version after backing up your own work.

## Try the editor

1. Start in **Studio**. Switch from **Linear** to **Mesh** to explore the new controls. Drag a ring to position a colour. Drag a divider below the canvas to change the balance between two colours. Try **Ribbon**, **Orbit** or **Tide**.
2. Choose a ring, open **Palette**, filter by **Blue** and search for **Cobalt**. Check the target stop and click the swatch. Studio reopens with that colour applied. Click a colour in the inspector to mix a custom shade, or type a hex value and press Enter.
3. Drag a row by its grip or focus the grip and use the arrow keys. On a ring, origin or divider, use arrows for small adjustments and hold Shift for steps of 10 percentage points. Undo with Ctrl+Z or ⌘Z and add Shift to redo.
4. Expand **Texture** to adjust softening or grain. Use the **Fit** menu to choose a locked frame for an exact preview. Fit fills the workspace and exports a square. Choose **9:16** for 1080 × 1920.
5. Open **Export** to check the final framing and download the files. Use **Import JSON** for a gradient-only document from this or an earlier release. Project backups also include the attached reference files.
6. **Copy CSS** gives a native gradient for plain linear, radial and conic designs. Mesh, fields, patterns, materials and textured artwork use a PNG embedded in CSS to preserve the result. These declarations can be several megabytes. For smaller stylesheets, save the PNG as a separate asset and reference its URL.
7. **Samples** opens the six earlier studies. Choose **Back to editor** to resume your active design.

For an offline comparison, open [examples/index.html](examples/index.html) directly after extraction. Compare the CSS and PNG for each of the four styles. Import [the Afterglow portrait](examples/mesh-portrait.json) in Studio to edit it.

## Start locally

Use **Node.js 24.x** and **npm 11.x**. Extract the entire ZIP and open a terminal in the `chromafold` folder that contains `package.json`.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, usually [http://localhost:5173/](http://localhost:5173/). Stop the server with Ctrl+C. The first install requires access to the npm registry. No API key, environment file or database is needed.

## Run the production build

```sh
npm run build
npm run preview
```

Open the URL printed by the preview server. Use HTTP to serve the compiled files because the browser loads JavaScript modules. The Phase 9 ZIP includes a ready-built `dist/` for the root path. Running the build regenerates it.

### Check a GitHub Pages project path

For a repository called `chromafold`, run the following commands from a terminal on Windows, macOS or Linux.

```sh
npm run build -- --base=/chromafold/
npm run preview -- --base=/chromafold/
```

Open [http://localhost:4173/chromafold/](http://localhost:4173/chromafold/) if port 4173 is available. Reload, open **Project notes** and check the base path. Replace `chromafold` in both commands when using another repository name.

You can also set the process environment variable `VITE_BASE_PATH` before starting either command. The default is `/`. For example, in PowerShell use `$env:VITE_BASE_PATH = '/my-repo/'`. Clear it with `Remove-Item Env:VITE_BASE_PATH` when finished. Use the same base for the build and preview.

## Verify changes

```sh
npx playwright install chromium --only-shell
npm run verify
```

On a Linux machine missing browser libraries, install them with `npx playwright install --with-deps chromium --only-shell`. To use a local Chromium binary instead, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute executable path. The browser runs the end-to-end tests and optional motion experiments.

| Command                    | Result                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run format`           | Apply Prettier to source, configuration and Markdown                                                        |
| `npm run format:check`     | Check formatting without writing files                                                                      |
| `npm run lint`             | Check typed ESLint rules, React hooks and Fast Refresh                                                      |
| `npm run typecheck`        | Check strict TypeScript without emitting files                                                              |
| `npm test`                 | Run Vitest once                                                                                             |
| `npm run measure:fields`   | Measure local frame timings and check every loop boundary                                                   |
| `npm run probe:motion`     | Encode and decode a two-second Flow sample using WebCodecs                                                  |
| `npm run test:watch`       | Rerun unit tests as files change                                                                            |
| `npm run check`            | Run formatting checks, lint, unit tests, type checks and a production build                                 |
| `npm run test:e2e`         | Build a separate copy under a repository subpath and run Playwright on port 4177                            |
| `npm run review:catalogue` | After building, save, reopen and export all 33 styles in Chromium. Results go to `test-results/catalogue/`. |
| `npm run verify`           | Run all checks including browser tests                                                                      |

The smoke tests use `/chromafold/` by default. Set `SMOKE_BASE_PATH` to test a different path. They use `.smoke-dist/` and leave `dist/` intact. The GitHub Actions workflow runs these checks with read-only permissions. No deployment workflow is enabled.

## Source layout

| Location                          | Purpose                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `src/main.tsx`                    | React entry point                                                                  |
| `src/App.tsx`, `src/Sections.tsx` | Navigation, section views and project information                                  |
| `src/editor/`                     | Versioned document, renderer, editor controls, history, file transfer and tests    |
| `examples/`                       | Offline comparison, original gradient exports, project backups and a link fragment |
| `src/materials/`                  | Material settings, shaders, path and shape editing, tube lettering and tests       |
| `src/catalogue/`                  | Category membership, preset dispatch, capabilities, Popular and Surprise           |
| `src/scenes/`                     | Four scenic renderers and three original effects                                   |
| `src/patterns/`                   | Pattern registry, shared geometry, Canvas rendering and SVG serialization          |
| `src/fields/`                     | WebGL2 shaders, presets, playhead, rendering controls and capability messages      |
| `scripts/`                        | Optional measurement and codec experiments                                         |
| `src/projects/`                   | IndexedDB storage, project controls, backup format and sharing                     |
| `src/studio/`                     | Canvas, inspector, sample artwork, fixed presets and tests                         |
| `src/ui/`                         | Header, accessible dialog and theme preference                                     |
| `src/styles/`                     | Tailwind entry, typography, themes, artwork and layout                             |
| `src/assets/`                     | Artwork imported and fingerprinted by Vite                                         |
| `public/`                         | Unhashed project mark and third-party licence notices                              |
| `config/`                         | Base-path handling and unit tests                                                  |
| `tests/e2e/`                      | Production browser tests                                                           |
| `docs/`                           | Review evidence, roadmap and feature matrix                                        |

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before working on a change. This review copy includes the [MIT licence](LICENSE) for original work. Confirm the public name and licence before release. Dependencies and fonts retain their own terms, listed in the [asset register](docs/ASSETS.md) and [notices](public/third-party-licenses.txt). Package publication is disabled.
