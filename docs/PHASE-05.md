# Phase 5 review · Local projects, recovery and sharing

**Chromafold 0.5.0 is ready for review.** Phase 4 was approved on 14 December 2026. The editor still has four of the [33 planned gradient types](style-matrix.csv). Phase 6 has not started. Nothing was published.

## Try it

[Run the editor](../README.md#start-locally) using Node.js 24 and npm 11. For the offline comparison and downloadable samples alone, open [examples/index.html](../examples/index.html) directly. The editor requires an HTTP server.

1. Choose Mesh, select Orbit and use **Save → Save to collection**. Give the design a name. Switch to Radial and save a second copy. Change a colour without saving another copy. After **Draft saved**, reload. The edited colour should return. The saved copies retain their original colours.
2. In **Saved**, duplicate a project. Select the bin on the original, cancel once, then confirm removal. Reload and check that the duplicate and the second design remain. Open one card. The confirmation offers to back up your current draft before replacing it.
3. Open **Share**, check the information about included settings and copy the link. Try it in a separate browser profile with the local server running. Edit the shared copy, save it, then choose **Back to draft**. The previous draft should be unchanged.
4. Choose **Export → Project backup**. Attach an image and download the backup. In **Saved**, choose **Open backup** and confirm. Check the attachment under **Project backup**. It can be downloaded independently.
5. To check recovery without changing browser settings, open the included emergency backup below. Its angle should be 209°. The browser tests simulate failure without filling a drive or clearing real browser data.

## Actual files

| Sample                                                                                            | How it was produced                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Afterglow project](../examples/afterglow.chromafold)                                             | The editor downloaded this 9:16 mesh with the [Solstice radial image](../examples/radial.png) attached. The attachment survives reopening, duplication and removal of the original.                               |
| [Emergency backup](../examples/recovered.chromafold)                                              | Downloaded from the storage warning with IndexedDB disabled. A separate browser profile reopened it and restored the edit after reload.                                                                           |
| [Link fragment](../examples/afterglow-fragment.txt)                                               | Copied from Share for the Afterglow portrait. Append the entire fragment, starting with `#cf1.`, to the running app URL. Keeping the fragment separate avoids tying it to a particular server or repository name. |
| [Editable JSON](../examples/mesh-portrait.json) and [portrait PNG](../examples/mesh-portrait.png) | Reference files for the same design. The JSON captures the frame, seed, geometry, stops and texture. The downloaded image is 1080 × 1920.                                                                         |

## Before and after

These are browser captures of the actual interface. The six named designs in the screenshots were made for this review. New users start with an empty collection.

| Layout               | Phase 4 Saved                                | Phase 5 Saved                                                                         | Draft and projects                                                                                                                               | Sharing and recovery                                                                                                                                        |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop · 1440 × 900 | [Before](review/phase-05/desktop-before.png) | [Light](review/phase-05/desktop-saved.png) · [Dark](review/phase-05/desktop-dark.png) | [Restored draft](review/phase-05/desktop-recovery.png) · [Save](review/phase-05/desktop-save.png) · [Backup](review/phase-05/desktop-backup.png) | [Share](review/phase-05/desktop-share.png) · [Shared copy](review/phase-05/desktop-shared.png) · [Storage warning](review/phase-05/desktop-unavailable.png) |
| Tablet · 768 × 1024  | [Before](review/phase-05/tablet-before.png)  | [Light](review/phase-05/tablet-saved.png) · [Dark](review/phase-05/tablet-dark.png)   | [Restored draft](review/phase-05/tablet-recovery.png) · [Save](review/phase-05/tablet-save.png) · [Backup](review/phase-05/tablet-backup.png)    | [Share](review/phase-05/tablet-share.png) · [Shared copy](review/phase-05/tablet-shared.png) · [Storage warning](review/phase-05/tablet-unavailable.png)    |
| Phone · 390 × 844    | [Before](review/phase-05/phone-before.png)   | [Light](review/phase-05/phone-saved.png) · [Dark](review/phase-05/phone-dark.png)     | [Restored draft](review/phase-05/phone-recovery.png) · [Save](review/phase-05/phone-save.png) · [Backup](review/phase-05/phone-backup.png)       | [Share](review/phase-05/phone-share.png) · [Shared copy](review/phase-05/phone-shared.png) · [Storage warning](review/phase-05/phone-unavailable.png)       |

## Storage and portability

| Area           | Behaviour and limits                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local draft    | One automatic draft per browser profile, origin and app base path. The theme is a small localStorage preference. IndexedDB stores the draft, named projects, PNG thumbnails and local image blobs. Browser cleanup, private session expiry and eviction can remove local data.                                                                                                                                               |
| Saving         | Save creates a named snapshot. Every copy has a separate storage key. A duplicate also receives a new document ID. Removing a saved project requires confirmation and removes its thumbnail and attachment set in the same transaction.                                                                                                                                                                                      |
| Recovery       | Only committed changes are written. An in-progress gesture, uncommitted text, cancelled picker or undo history is excluded. A revision check stops a stale tab overwriting newer work. Keep a backup before reloading when a warning appears. Refresh to see another tab’s collection changes.                                                                                                                               |
| Shared copy    | A link starts an isolated session. Autosave is off for that copy. Explicitly save or back it up to keep edits. A shared link is readable by anyone holding it and may remain in browser history. It contains the complete design JSON including name, IDs, seed and frame. It excludes local attachments, history, preferences and the collection.                                                                           |
| Link format    | The `#cf1.` fragment contains URL-safe base64 of a DEFLATE stream with a zlib wrapper. The fragment is limited to 4,096 characters and decoding stops above 32 KiB. The editor checks UTF-8, JSON structure, design version and field limits. Query parameters are omitted. The app path is retained, so no server rewrite is necessary.                                                                                     |
| Project format | A .chromafold file is a version 1 UTF-8 JSON envelope with format, version, design and assets. Each attachment carries a filename, image type and base64url data. It accepts up to eight PNG, JPEG or WebP files, 4 MiB per image, 8 MiB combined and 12 MiB for the whole backup. It checks the type, extension and file signature. Reference files are attachments only. Image composition remains scheduled for Phase 10. |
| Fallback       | A failed local write leaves the editor usable and presents a backup action. If space is available again, Retry writes the latest working draft. A conflicting tab requires a backup and reload. Unsupported compression or clipboard access leaves project download or manual copy available.                                                                                                                                |

### Changed files

- `src/projects/database.ts` and `workspace.ts` implement storage, transactions, persistence, tab conflicts and separate workspaces for links.
- `src/projects/portable.ts` and `download.ts` validate and encode links and project files. `Dialogs.tsx`, `Saved.tsx` and `Notices.tsx` add project controls and recovery notices.
- `src/App.tsx`, `main.tsx`, `Sections.tsx`, `ui/Header.tsx`, `editor/useEditor.ts`, `editor/Actions.tsx`, `editor/Transfer.tsx` and `editor/Frame.tsx` integrate the features. `src/styles/projects.css` adds responsive views and adjustments for compact portraits.
- `src/projects/portable.test.ts`, `tests/e2e/projects.spec.ts`, `examples.spec.ts` and `studio.spec.ts` check new and existing workflows. Package metadata, the README, offline examples, review captures and developer documentation are updated. No new dependencies were introduced.

## Verification

| Check                     | Result                                                                                                                                                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved Phase 4 baseline | 54 unit and 90 browser tests passed before development.                                                                                                                                                                    |
| Clean extraction          | Fresh npm install, formatting, typed lint, strict TypeScript and production build passed. The nested preview used `/examples/chromafold-editor/`.                                                                          |
| Unit tests                | 64 passed. New tests cover Unicode, compression limits, invalid fields, file boundaries, backwards compatibility and attachment bytes.                                                                                     |
| Browser tests             | 123 passed in Chromium across desktop, tablet and phone profiles. The 33 new cases include recovery, duplication, removal, sharing, manual copy, blocked storage, quota rollback, retry, tab conflicts and portable files. |
| Immediate refresh         | Repeated opening a saved project and refreshing immediately three times per profile. All nine checks passed after the editor began waiting for the replacement write.                                                      |
| Small screens             | Verified pointer access to the four portrait handles at 320 × 568, 568 × 320, 390 × 844, 760 × 950, 768 × 1024 and 1440 × 900.                                                                                             |

Follow [the verification instructions](../README.md#verify-changes) to repeat the suite. Testing used Linux, Node.js 24, npm 11 and headless Chromium 158. Tablet and phone profiles were emulated. Physical devices, Safari, Firefox, screen readers, actual storage exhaustion or eviction, a live GitHub Pages site and exact visual parity with the reference remain unverified. A localhost URL only works where that server is reachable.

## Approval

- [x] Save and reopen two projects, recover an edit on refresh and remove one saved copy independently.
- [x] Open a link in a separate profile, compare the document and reject malformed or oversized payloads.
- [x] Download and reopen a backup with browser storage blocked. Simulate quota rollback and recovery.
- [ ] Maintainer approves Phase 5.
- [ ] Maintainer authorizes Phase 6.
