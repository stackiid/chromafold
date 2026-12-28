# Asset and dependency register

The preview loads its font, artwork, icon, scripts and styles from the same origin. All art and icons in this version were made for Chromafold.

| Item                | Origin and version                                                                                                                    | Location                                           | Terms and changes                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------- |
| Afterglow           | Original static colour study                                                                                                          | `src/assets/afterglow.svg`                         | Project MIT licence. SVG paths, gradients, blur and a seeded grain pattern. |
| Chromafold mark     | Original eight-blade design                                                                                                           | `public/mark.svg`                                  | Project MIT licence. Shared by the header and favicon.                      |
| Interface symbols   | Original simple line icons                                                                                                            | `src/preview/`                                     | Project MIT licence. Inline SVG.                                            |
| Geist               | [Geist Project Authors](https://github.com/vercel/geist-font) through [Fontsource](https://fontsource.org/fonts/geist), package 5.3.1 | Latin variable WOFF2 in the generated asset bundle | SIL OFL 1.1. The font file is unmodified and hosted locally.                |
| React and React DOM | [Meta and contributors](https://github.com/facebook/react), 19.3.1                                                                    | Compiled JavaScript                                | MIT. Production modules bundled by Vite.                                    |
| Scheduler           | [React project](https://github.com/facebook/react/tree/main/packages/scheduler), 0.28.0                                               | Compiled JavaScript                                | MIT. Dependency of React DOM.                                               |
| Tailwind CSS        | [Tailwind Labs](https://github.com/tailwindlabs/tailwindcss), 4.3.5                                                                   | Generated stylesheet                               | MIT. Build-time utility generation and base styles.                         |

[Full third-party notices](../public/third-party-licenses.txt) are copied to the production root with each build. Keep this file with any distributed build. Review and refresh the entries after changing packages or adding assets. The lockfile records exact versions of build and test tools. No source code, branding, fonts, templates or artwork were taken from the reference editor.

The name Chromafold and the project MIT licence are proposals for review before public release. No name or domain availability check is implied.
