# Chromafold

A free, open-source gradient editor for developers, built for static hosting.

**Phase 3 of 15 · Gradient editor ready for review.** Create linear, radial and conic gradients, change colours and positions, undo changes and take the result into a web project. Phases 1 and 2 are approved.

![Chromafold gradient editor](docs/review/phase-03/desktop-light.png)

[Phone preview](docs/review/phase-03/phone-light.png) · [Review and downloads](docs/PHASE-03.md) · [Feature comparison](docs/FEATURES.md) · [Implementation roadmap](docs/ROADMAP.md)

## Try the editor

1. Choose **Linear**, **Radial** or **Conic**. Drag the circular handles on the strip below the canvas. You can also press the arrow keys, hold Shift for 10% steps, or use Home and End.
2. Click a colour tag to focus its hex field. Type a three- or six-digit hex value, then press Enter. Click the swatch for the browser colour picker. Use **Add stop** or the minus buttons to choose between two and eight stops.
3. Adjust the angle or origin. Drag the origin marker or use its arrow keys. Ctrl+Z or ⌘Z undoes an edit. Add Shift to redo.
4. Choose **Copy CSS** to paste a declaration into a CSS rule. **Export** previews the square PNG and offers downloads. **Download JSON before refreshing.** The theme persists, but the design and history are in memory. Reopen a file with **Import JSON** next to Copy CSS.
5. **Samples** opens six fixed studies. **Back to editor** restores the active gradient. Sample titles, controls and tags are preview aids and stay out of the exported files.

For an offline comparison, open [the example page](examples/index.html) directly after extraction. It pairs the generated CSS with the actual PNGs for all three designs. Try importing [the conic example](examples/conic.json).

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

Open the URL printed by the preview server. Use HTTP to serve the compiled files because the browser loads JavaScript modules. The Phase 3 ZIP includes a ready-built `dist/` for the root path. Running the build regenerates it.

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

| Location                          | Purpose                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `src/main.tsx`                    | React entry point                                                               |
| `src/App.tsx`, `src/Sections.tsx` | Navigation, section views and project information                               |
| `src/editor/`                     | Versioned document, renderer, editor controls, history, file transfer and tests |
| `examples/`                       | Solstice CSS, PNG and JSON examples with an offline comparison page             |
| `src/studio/`                     | Canvas, inspector, sample artwork, fixed presets and tests                      |
| `src/ui/`                         | Header, accessible dialog and theme preference                                  |
| `src/styles/`                     | Tailwind entry, typography, themes, artwork and layout                          |
| `src/assets/`                     | Artwork imported and fingerprinted by Vite                                      |
| `public/`                         | Unhashed project mark and third-party licence notices                           |
| `config/`                         | Base-path handling and unit tests                                               |
| `tests/e2e/`                      | Production browser tests                                                        |
| `docs/`                           | Review evidence, roadmap and feature matrix                                     |

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before working on a change. This review copy includes the [MIT licence](LICENSE) for original work. Confirm the public name and licence before release. Dependencies and fonts retain their own terms, listed in the [asset register](docs/ASSETS.md) and [notices](public/third-party-licenses.txt). Package publication is disabled.
