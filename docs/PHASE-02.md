# Phase 2 review · Responsive Studio

**Ready for visual approval.** [Phase 1](PHASE-01.md) is approved. The current build is 0.2.0. Phase 3 has not started. Nothing has been published.

## Compare the layouts

The [previous desktop](review/desktop.png), [previous phone](review/phone.png) and [original notes](review/notes.png) show the Phase 1 preview. The six new captures below are proposed baselines. All use the same original Afterglow artwork so the spacing, type and controls can be compared directly.

| Layout               | Light                                      | Dark                                     | What to look for                                                        |
| -------------------- | ------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------- |
| Desktop · 1440 × 900 | [Light](review/phase-02/desktop-light.png) | [Dark](review/phase-02/desktop-dark.png) | Side panel, four swatches, canvas tags and action bar                   |
| Tablet · 768 × 1024  | [Light](review/phase-02/tablet-light.png)  | [Dark](review/phase-02/tablet-dark.png)  | Canvas above scrollable controls, six styles in one row                 |
| Phone · 390 × 844    | [Light](review/phase-02/phone-light.png)   | [Dark](review/phase-02/phone-dark.png)   | Section menu, compact tags, two rows of styles and collapsible controls |

## Five-minute walkthrough

1. [Start the app](../README.md#start-locally). In **Design**, choose **Silk** and **Lagoon**. Scroll to **Colours**. The canvas stays in view. Open a colour, compare its HEX and RGB values with the corresponding tag, then press Escape. Focus returns to the control you used.
2. Focus **Design** and use Left, Right, Home or End to switch tabs. Choose **Italic** in **Text**. Hide and restore the sample title. Open **Image**, read the upload availability message and return to Design.
3. With focus in the controls, press Escape, then Enter to reopen them. Hide the tags, inspect the balance strip, shuffle the colour preset and try **Reset view**. It restores Afterglow, Flow, the serif title and visible tags.
4. Enter **Fullscreen**. Toggle the title and press Escape. The preview fills the current browser tab and leaves browser controls available. Focus returns to Fullscreen.
5. Choose a composition from **Gallery**. Use **Palette** to switch its colours. Visit **Saved** and **What’s new**, then return to Studio. The selected sample is preserved while navigating.
6. Change the theme and reload. The theme should persist if storage is available. Open **Project notes** using the question mark to check the base path and open the original SVG.

## Scope and design choices

This phase makes the workspace interactive using six fixed styles and eight fixed colour presets. Four equal segments in the balance strip open colour information. Their 25% values illustrate the split and do not measure pixel coverage. The title follows the preset. Leaving the page discards sample choices. Only the theme is stored locally.

Editable gradients, undo, redo and initial exports belong to Phase 3. Saving designs is scheduled for Phase 5. Custom text and local images are scheduled for Phase 10. The preview contains no account flow, analytics or cloud storage. See the [roadmap](ROADMAP.md) and [feature comparison](FEATURES.md) for remaining work.

- The inspector sits beside the canvas from 960 CSS pixels wide. Narrower layouts dock the controls underneath. Short landscape screens up to 560 pixels tall use compact side controls. Navigation moves into a menu below 760 pixels and in short landscape layouts.
- Desktop side margins scale between 24 and 80 pixels. The panel spans 316–376 pixels with a 16–28 pixel workspace gap. Smaller screens use compact spacing. Surface, stroke, shadow, focus and colour tokens are in `src/styles/base.css`.
- Geist handles interface text. Instrument Serif supplies the sample title. Light and dark surfaces pick up a soft tint from the selected preset. Reduced motion removes transitions. The initial theme follows the system preference unless the browser has a saved choice.

## Changed files

| Files                                                                  | Change                                                                                                                       |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `index.html`, `src/main.tsx`, `src/App.tsx`, `src/Sections.tsx`        | Replace the temporary `src/preview/` page with Studio and four companion sections. Keep the notes and original artwork link. |
| `src/ui/`                                                              | Header, compact navigation, native dialogs and theme preference                                                              |
| `src/studio/`                                                          | Inspector, preview, fullscreen, sample studies, palette definitions and unit tests                                           |
| `src/styles/`                                                          | Theme tokens, responsive layouts, artwork, typography and focus styles                                                       |
| `package.json`, `package-lock.json`, `public/third-party-licenses.txt` | Local Instrument Serif fonts and Lucide icons with [licences](ASSETS.md)                                                     |
| `playwright.config.ts`, `tests/e2e/`                                   | Production checks for desktop, tablet and phone, plus viewport changes                                                       |
| `README.md`, `docs/`                                                   | Setup, phase status, design review and six current captures                                                                  |

## Verification

Run `npm ci` and [the verification commands](../README.md#verify-changes) from the extracted project. The production browser suite builds its own copy, so it leaves the ZIP’s root-path build intact.

| Check                                                          | Result                                                                                                                                                                                  |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved Phase 1 before changes                                | 13 unit and 6 Chromium checks passed                                                                                                                                                    |
| Formatting, typed lint, strict TypeScript and production build | Passed                                                                                                                                                                                  |
| Vitest                                                         | 17 tests passed for base paths, sample data and preset selection                                                                                                                        |
| Playwright                                                     | 36 tests passed, 12 per profile. Includes refresh, local assets, keyboard focus, theme storage, reduced motion, dialogs, fullscreen, sections, tabs, swatches and control reachability. |
| Responsive review                                              | Six light and dark screenshots compared. The layout checks cover 17 additional viewport sizes from 320 × 568 to 1920 × 1080, including short landscape cases.                           |
| Static hosting                                                 | Root build included. Production browser checks also run under a nested project path. No public deployment.                                                                              |

The test environment used Linux, Node.js 24, npm 11 and headless Chromium 158 via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. Tablet and phone are emulated viewports with touch support. Physical devices, assistive technology, Firefox, Safari, hosted GitHub Actions and live GitHub Pages remain untested. The screenshots were captured locally. The browser tests write new copies under `test-results/` and leave the review files untouched.

## Approval

- [x] Compare three layouts in two themes and check for clipping, blocked targets and unexpected document scrolling.
- [x] Verify tab and dialog navigation, Escape, focus return and theme changes after refresh.
- [ ] Maintainer approves the six captures as the baseline for future visual comparisons.
- [ ] Maintainer authorizes Phase 3.
