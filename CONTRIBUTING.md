# Contributing to Chromafold

Start with [the local setup](README.md#start-locally). Find the feature and its phase in [the comparison sheet](docs/FEATURES.md). Each review should have a single purpose and a reproducible way to verify the result.

## Development practices

- Use the lockfile and the supported Node and npm versions. Keep the lockfile with any package changes.
- Use strict TypeScript and keep browser modules free of Node-only imports. Put interface components close to the feature that uses them. Add shared modules only when two features need them.
- Keep the site usable from a static repository path. Import assets through Vite or prefix public filenames with `import.meta.env.BASE_URL`. Avoid root-relative runtime paths.
- Keep artwork and project data in the browser. Never add tracking, a secret key or a required remote rendering service.
- For future renderers, separate parameters and pure calculations from React controls. Use explicit size, seed and time so a preview can be compared with an export.
- Use accessible native controls, keyboard focus indicators and descriptive labels. Document any interaction requiring a mouse and its keyboard alternative.
- Write original code and artwork. Record authors, source URLs, licence terms and changes in [the register](docs/ASSETS.md). Include the required notices in the production build.

## Before submitting

1. Run `npm run format` and inspect the resulting diff.
2. Run `npm run verify`. Add unit tests for new logic and browser coverage for visibly changed flows.
3. Check the production build under a nested URL, refresh it and inspect any failed requests.
4. Include the reason for the change, test results, known limitations and the phase it affects. For interface changes include desktop and phone captures without personal information.
5. Keep generated bundles, caches, traces, API credentials and installed dependencies out of Git.

A useful bug report includes the browser and viewport, reproduction steps, expected result and actual result. Use a minimal public example. Avoid sharing private designs, files or URL fragments.

## Review process

Finish one phase at a time. Record results in the current review document and leave the phase awaiting the maintainer’s approval. A request for revisions stays in that phase. Publishing a public site requires explicit release approval.
