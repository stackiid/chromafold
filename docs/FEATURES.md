# Editor scope and reference comparison

The target is a free, browser-only tool for developers. A visitor should eventually be able to start with a preset, edit it locally and use the result in a project without signing in. The reference observations below come from the 13 December 2026 desktop review of [FeralUI Gradient Builder](https://feralui.dev/gradients). The implementation uses original assets and algorithms.

**Current state** — The [Phase 9 editor](PHASE-09.md) offers 33 free styles across Basic, Fields, Patterns, Materials, Scenes and Originals. Popular selects nine of the same styles. The [coverage table](catalogue-coverage.csv) lists every preset, available output, tested change and fidelity note. Nineteen styles animate. Ten offer editable SVG stills. All offer PNG, CSS and editable JSON. Studio includes 126 swatches, a picker, five frames, local projects, backups and share links. The remaining sections describe the longer-term comparison targets.

## Five sections

| Section    | Observed reference behaviour                                                                | Independent target                                                                              | Phase     |
| ---------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------- |
| Studio     | Design, Text and Image panels beside a live canvas, with an action row and balance controls | Responsive editing surface with keyboard and touch access                                       | 2–4, 6–10 |
| Gallery    | 35 editable designs in six categories, including seven story compositions                   | At least 35 original designs, with posters, brand, music, editorial, social and stories filters | 11        |
| Palette    | 102 named colours, family filters, search, contrast labels and three sort modes             | Curate at least 102 entries independently. Assign the chosen swatch to the active stop          | 4         |
| Saved      | Empty state, saved count, reopening and removal of a favourite                              | Local drafts, saved designs, duplication, removal and project backup                            | 5         |
| What’s new | Release notes and guided assistance                                                         | Static release history and dismissible keyboard help                                            | 11        |

## Layouts and editor states

| Area                  | Observed on desktop                                                                                                          | Proposed behaviour and review                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace             | Top navigation, scrollable left controls, large right canvas, balance strip and bottom actions                               | Review at 1440 × 900. Protect usable canvas space and keep the current selection visible.                                                                                             |
| Narrow layouts        | No physical phone or tablet was evaluated in the reference review                                                            | Test 768 × 1024 and 390 × 844. Try collapsible controls under the canvas with labelled touch actions. Confirm the design in Phase 2.                                                  |
| Focus modes           | Fullscreen, tag visibility, light and dark themes, fit and locked frames                                                     | Preserve the design across view changes. Support fit, square, 4:5, 9:16 and 16:9. Exclude handles and guides from downloads.                                                          |
| Design                | Presets, custom swatches, draggable rings and division handles, colour order, reset, shuffle, blur and grain                 | Distinguish spatial location from colour weight. Retain compatible palette settings across type changes. Group a drag into one undo step.                                             |
| Text                  | Multiple boxes, typography, line and letter spacing, effects, curve, rotation and skew. The update history mentions 28 fonts | Plan 28 redistributable fonts. Match wrapping, alignment, transforms and shadows in previews and exports.                                                                             |
| Image                 | Sample logo controls included replace, tint, size, rotation, rounding, opacity, shadow and blur                              | Store image blobs locally. Check deletion, large uploads, unsupported formats and recovery from a backup file.                                                                        |
| Contrast              | Per-layer ratios, percentage coverage, body and large text targets, three colour-vision simulations                          | Document sampling limits on moving imagery. Test against known contrast pairs.                                                                                                        |
| Projects              | Saved items reopened. A copied URL restored the preview context and text but omitted the sample logo                         | Use versioned, size-limited fragments for portable settings. Explain excluded layers before sharing. Offer a project bundle for full fidelity. Handle corrupt files and full storage. |
| Showroom              | Tile, Link, Card, Phone, Desktop, Type and Landing views                                                                     | Test all seven. Preserve selected palette, context and any tile layout settings in shared state.                                                                                      |
| Premium and analytics | Paid export prompts existed for some styles. The site describes tracking on export                                           | Provide original free alternatives, keep user designs local and omit billing, external tracking and hosted accounts.                                                                  |

## Style inventory

The [comparison matrix](style-matrix.csv) records all 33 unique targets from the reference picker with their controls, proposed implementation approach, phase and status. Popular is a shortcut collection. Working reference labels do not determine final names. Each target now has an original preset, a tested control change and a verified still export after saving and reopening. The three free alternatives are Beacon, Slipstream and Impasto.

| Reference family           | Distinct targets | Planned work |
| -------------------------- | ---------------: | ------------ |
| Fields                     |               10 | 4, 6, 8      |
| Strips                     |                7 | 3, 7, 8      |
| Objects                    |                9 | 3, 7, 8      |
| Scenes                     |                4 | 9            |
| Advanced free alternatives |                3 | 9            |

## Keyboard actions

The editor shortcut menu and showroom listed the following actions. Proposed keyboard behaviour suppresses global letter shortcuts while typing and keeps focus in an active dialog. macOS Command equivalents are proposed additions.

| Context     | Keys                           | Action                              |
| ----------- | ------------------------------ | ----------------------------------- |
| Studio      | E, S, P, R                     | Export, share, preview, surprise    |
| Studio      | Ctrl+Z, Ctrl+Shift+Z           | Undo, redo                          |
| Colour list | Arrow keys on a reorder handle | Move a swatch                       |
| Preview     | Left or Right arrow, Space     | Change context or cycle palette     |
| Preview     | R, I, Escape                   | Remix, change ink, return to Studio |
| All dialogs | Tab, Shift+Tab, Escape         | Navigate, dismiss, restore focus    |

## Output contracts

| Format | Observed or advertised                                                                                                        | Proposed validation                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| PNG    | Size presets, noise and labels                                                                                                | Verify actual dimensions, transparency, clipboard and a 4K sample where feasible                                  |
| JPG    | Custom and preset raster dimensions                                                                                           | Check flattening, colour and file type                                                                            |
| SVG    | Compact and layered variants                                                                                                  | Inspect named layers in a vector editor and report embedded raster portions                                       |
| HTML   | Self-contained page                                                                                                           | Open offline and test escaping of user text                                                                       |
| CSS    | Profile and code preview                                                                                                      | Paste into a clean page. Disclose shader approximations and fallbacks                                             |
| JSON   | Colour profiles and structured settings                                                                                       | Validate, round-trip and migrate older supported versions                                                         |
| React  | Component code, with some overlays omitted in the reference                                                                   | Mount in a clean demo and state dependencies and unsupported layers                                               |
| MP4    | Animated types offered 4, 6, 8 or 10 seconds at 30 fps in three quality modes. A completed reference download was unconfirmed | Check browser support, cancellation and memory. Decode an actual four-second 120-frame clip and inspect the seam. |

Proposed code output profiles include sRGB, Display P3, OKLCH and linear sRGB. Treat CMYK as an estimate without a print profile. Expand the matrix per renderer with precise, approximate, rasterized or unavailable export behaviour during export work.
