# Phase 1 review · Project foundation

**Status** — Approved. This file records the original Phase 1 build. See [Phase 2](PHASE-02.md) for the current interface.

## What to review

- **Working name and mark** — Chromafold, with an original eight-blade symbol. The project name can change before publication.
- **Proposed licence** — MIT for original code and art, with third-party terms recorded separately. The licence file and package metadata currently reflect that proposal.
- **Scope** — Free browser-only editing with no paid feature tier. Review [the feature comparison](FEATURES.md) and [33 target styles](style-matrix.csv) before beginning the Studio design.
- **Preview** — Afterglow is a static illustration used to check the project setup. It is independent of the upcoming editor and does not implement the gradient engine.

## What changed

| Files                                                                                | Purpose                                                                               |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `package.json`, lockfile, `.nvmrc`, TypeScript, ESLint, Prettier and editor settings | Reproducible toolchain with strict checks                                             |
| `index.html`, `src/`, `public/`                                                      | React entry point, preview, dialog, Tailwind styles, local assets and licence notices |
| `vite.config.ts`, `config/`                                                          | Static builds and validated root or subpath settings                                  |
| `playwright.config.ts`, `tests/e2e/`                                                 | Browser checks using an isolated production build                                     |
| `.github/workflows/ci.yml`                                                           | Read-only checks on push, pull request or manual execution                            |
| README, licence, contribution guide and `docs/`                                      | Setup, ownership, review evidence, targets and roadmap                                |

## Verification

The foundation was installed in a fresh local Git checkout with `npm ci` and checked with `npm run verify`. The production assets from the clean checkout matched the development checkout. Test machine used Linux, Node.js 24.24.0, npm 11.21.3, Playwright 1.66.0 and Chromium 158.0.8127.0.

| Check                                                          | Result                                                                                                              |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Prettier, ESLint with zero warnings and TypeScript strict mode | Passed                                                                                                              |
| Vitest path cases                                              | 13 passed                                                                                                           |
| Production build                                               | Passed at the root and at `/chromafold/`                                                                            |
| Playwright on desktop and emulated phone                       | 6 passed across two viewport profiles                                                                               |
| Reload and assets                                              | Local script, stylesheet, font, mark, artwork and notices resolved successfully                                     |
| Interaction                                                    | Keyboard and pointer open and dismiss the notes dialog. Escape restores focus. The original SVG opens in a new tab. |
| Extra development check                                        | No horizontal overflow at 320, 360, 390, 600, 768, 851, 1024, 1440 and 1920 CSS pixels                              |

The standard Playwright browser download was unavailable in the build environment. The local tests used a separate Chromium binary from the npm package `@sparticuz/chromium`, selected through Playwright’s executable override. This binary is not a project dependency. The workflow uses Playwright’s standard installer. Hosted GitHub Actions, actual GitHub Pages, Firefox, Safari, Windows and physical touch devices have not been tested.

## Manual review

1. Run `npm ci` and `npm run dev` in the project folder. Compare the screen with the [desktop](review/desktop.png) and [phone](review/phone.png) captures. There is no earlier screen because this is the first implementation.
2. Press Tab and Enter to open [Project notes](review/notes.png). Press Escape to return to the trigger.
3. Open the artwork using the diagonal arrows. The new tab should show just the original SVG.
4. Follow the [repository path test](../README.md#check-a-github-pages-project-path). Reload the page and check the base path in Project notes.

## Approval

- [x] Install from the lockfile, lint, type-check, test and build from a fresh checkout.
- [x] Confirm that the production preview survives refresh under a repository path with correctly loaded assets.
- [x] Maintainer approved the foundation for continued development. Confirm the public identity and licence before release.
- [x] Maintainer authorized starting Phase 2.
