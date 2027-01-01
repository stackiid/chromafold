# Chromafold

A free, open-source gradient editor for developers, built for static hosting.

**Phase 4 of 15 · Colour tools, mesh and framing are ready for review.** Phases 1–3 are approved. Work with linear, radial, conic and mesh gradients. Choose from 126 named colours or mix your own, then export the design as PNG, CSS or editable JSON.

![Chromafold mesh editor](docs/review/phase-04/desktop-mesh.png)

[Phone preview](docs/review/phase-04/phone-mesh.png) · [Phase 4 review and example downloads](docs/PHASE-04.md) · [Feature comparison](docs/FEATURES.md) · [Implementation roadmap](docs/ROADMAP.md)

## Try the editor

1. Start in **Studio**. Switch from **Linear** to **Mesh** to explore the new controls. Drag a ring to position a colour. Drag a divider below the canvas to change the balance between two colours. Try **Ribbon**, **Orbit** or **Tide**.
2. Choose a ring, open **Palette**, filter by **Blue** and search for **Cobalt**. Check the target stop and click the swatch. Studio reopens with that colour applied. Click a colour in the inspector to mix a custom shade, or type a hex value and press Enter.
3. Drag a row by its grip or focus the grip and use the arrow keys. On a ring, origin or divider, use arrows for small adjustments and hold Shift for steps of 10 percentage points. Undo with Ctrl+Z or ⌘Z and add Shift to redo.
4. Expand **Texture** to adjust softening or grain. Use the **Fit** menu to choose a locked frame for an exact preview. Fit fills the workspace and exports a square. Choose **9:16** for 1080 × 1920.
5. Open **Export** to check the final framing and download the files. **Download JSON before refreshing.** Only the theme persists locally. Use **Import JSON** to reopen a design from this or the previous version.
6. **Copy CSS** gives a native gradient for plain linear, radial and conic designs. Mesh and textured artwork use a PNG embedded in CSS to preserve the result. These declarations can be several megabytes. For smaller stylesheets, save the PNG as a separate asset and reference its URL.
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

Open the URL printed by the preview server. Use HTTP to serve the compiled files because the browser loads JavaScript modules. The Phase 4 ZIP includes a ready-built `dist/` for the root path. Running the build regenerates it.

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

On a Linux machine missing browser libraries, install them with `npx playwright install --with-deps chromium --only-shell`. To use a local Chromium binary instead, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute executable path. The browser is needed only for browser tests.

| Command                | Result                                                                           |
| ---------------------- | -------------------------------------------------------------------------------- |
| `npm run format`       | Apply Prettier to source, configuration and Markdown                             |
| `npm run format:check` | Check formatting without writing files                                           |
| `npm run lint`         | Check typed ESLint rules, React hooks and Fast Refresh                           |
| `npm run typecheck`    | Check strict TypeScript without emitting files                                   |
| `npm test`             | Run Vitest once                                                                  |
| `npm run test:watch`   | Rerun unit tests as files change                                                 |
| `npm run check`        | Run formatting checks, lint, unit tests, type checks and a production build      |
| `npm run test:e2e`     | Build a separate copy under a repository subpath and run Playwright on port 4177 |
| `npm run verify`       | Run all checks including browser tests                                           |

The smoke tests use `/chromafold/` by default. Set `SMOKE_BASE_PATH` to test a different path. They use `.smoke-dist/` and leave `dist/` intact. The GitHub Actions workflow runs these checks with read-only permissions. No deployment workflow is enabled.

## Source layout

| Location                          | Purpose                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------- |
| `src/main.tsx`                    | React entry point                                                                 |
| `src/App.tsx`, `src/Sections.tsx` | Navigation, section views and project information                                 |
| `src/editor/`                     | Versioned document, renderer, editor controls, history, file transfer and tests   |
| `examples/`                       | Solstice and Afterglow CSS, PNG and JSON examples with an offline comparison page |
| `src/studio/`                     | Canvas, inspector, sample artwork, fixed presets and tests                        |
| `src/ui/`                         | Header, accessible dialog and theme preference                                    |
| `src/styles/`                     | Tailwind entry, typography, themes, artwork and layout                            |
| `src/assets/`                     | Artwork imported and fingerprinted by Vite                                        |
| `public/`                         | Unhashed project mark and third-party licence notices                             |
| `config/`                         | Base-path handling and unit tests                                                 |
| `tests/e2e/`                      | Production browser tests                                                          |
| `docs/`                           | Review evidence, roadmap and feature matrix                                       |

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before working on a change. This review copy includes the [MIT licence](LICENSE) for original work. Confirm the public name and licence before release. Dependencies and fonts retain their own terms, listed in the [asset register](docs/ASSETS.md) and [notices](public/third-party-licenses.txt). Package publication is disabled.
