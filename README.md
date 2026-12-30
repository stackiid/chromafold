# Chromafold

A free, open-source gradient editor for developers, built for static hosting.

**Phase 2 of 15 · Responsive Studio ready for review.** Phase 1 is approved. Try six sample styles with eight colour presets, inspect a colour and preview a title. Open Gallery or Palette to switch studies. Use the question mark for Project notes and the original Afterglow SVG.

This build uses fixed artwork. Only the theme persists when you reload. Editable gradients, history and the first exports are planned for Phase 3. Chromafold is a working name.

![Desktop preview of the Afterglow study](docs/review/phase-02/desktop-light.png)

[Phone preview](docs/review/phase-02/phone-light.png) · [Review checklist and all six screenshots](docs/PHASE-02.md) · [Feature comparison](docs/FEATURES.md) · [Implementation roadmap](docs/ROADMAP.md)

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

Open the URL printed by the preview server. Use HTTP to serve the compiled files because the browser loads JavaScript modules. The Phase 2 ZIP includes a ready-built `dist/` for the root path. Running the build regenerates it.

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

| Location                          | Purpose                                                    |
| --------------------------------- | ---------------------------------------------------------- |
| `src/main.tsx`                    | React entry point                                          |
| `src/App.tsx`, `src/Sections.tsx` | Navigation, section views and project information          |
| `src/studio/`                     | Canvas, inspector, sample artwork, fixed presets and tests |
| `src/ui/`                         | Header, accessible dialog and theme preference             |
| `src/styles/`                     | Tailwind entry, typography, themes, artwork and layout     |
| `src/assets/`                     | Artwork imported and fingerprinted by Vite                 |
| `public/`                         | Unhashed project mark and third-party licence notices      |
| `config/`                         | Base-path handling and unit tests                          |
| `tests/e2e/`                      | Production browser tests                                   |
| `docs/`                           | Review evidence, roadmap and feature matrix                |

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before working on a change. This review copy includes the [MIT licence](LICENSE) for original work. Confirm the public name and licence before release. Dependencies and fonts retain their own terms, listed in the [asset register](docs/ASSETS.md) and [notices](public/third-party-licenses.txt). Package publication is disabled.
