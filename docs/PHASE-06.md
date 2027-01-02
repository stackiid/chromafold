# Phase 6 review · Animation engine and atmospheric fields

**Chromafold 0.6.0 is ready for review.** Phase 5 was approved on 14 December 2026. The editor now supports 11 of the [33 planned styles](style-matrix.csv). Phase 7 awaits approval. Nothing has been published.

[Open the offline field samples](../examples/fields/index.html) after extraction to compare seven actual downloads and play a [two-second Flow clip](review/phase-06/flow-probe.mp4). The interactive Studio requires an HTTP server. See [local setup](../README.md#start-locally).

## Five-minute review

1. Select **Flow** in Studio. Your colours stay in place. Click **Electric tide** to load the preset. Change the scale and swirl, then enter a seed. Switch to **Sky** and try cloud size, wind and direction.
2. Choose **Aurora → North star**. Click Play if needed. Select 1.5×, adjust the preview resolution and try fullscreen. Return to Studio, pause for a few seconds, then resume. The playhead should advance from the same spot. In a background tab, playback should suspend.
3. Choose **1:1** and scrub to pause. Use the keyboard arrows for one-millisecond steps. Save a copy or share it. Leave Studio, reopen the saved design or use the link in another profile. Compare the seed, speed and time. Wait for **Draft saved** before reloading an edit.
4. Choose **Export** to see the time in seconds and download the PNG and JSON. Import a provided JSON below to reproduce the corresponding frame. Set a locked ratio to compare identical dimensions. Fit uses the available workspace and exports a square. Embedded CSS contains a still PNG.
5. Try **Still → Porcelain**. Rotate the composition or soften its folds with Mixing. Still has no playback controls. If WebGL2 is unavailable, **Use Linear** keeps your stops editable and the previous design remains available through Undo.

## Presets and downloaded files

Every style has four controls, an editable 32-bit seed, a named preset and the shared colour and texture controls. The six moving designs use an eight-second loop. Live speed ranges from 0.1× to 3×. Reduced motion keeps new selections paused. Imported, saved and shared documents open paused.

| Style and preset      | Controls                             | Seed |   Frame | Files                                                                           |
| --------------------- | ------------------------------------ | ---: | ------: | ------------------------------------------------------------------------------- |
| Flow · Electric tide  | Scale, distortion, swirl, angle      | 2319 | 1.350 s | [PNG](../examples/fields/Flow.png) · [JSON](../examples/fields/Flow.json)       |
| Sky · Drift           | Cloud size, warp, wind, direction    |  432 | 1.350 s | [PNG](../examples/fields/Sky.png) · [JSON](../examples/fields/Sky.json)         |
| Sunrise · First light | Sun size, curvature, brush, angle    |  719 | 1.350 s | [PNG](../examples/fields/Sunrise.png) · [JSON](../examples/fields/Sunrise.json) |
| Aurora · North star   | Light scale, folds, drift, direction |  651 | 1.350 s | [PNG](../examples/fields/Aurora.png) · [JSON](../examples/fields/Aurora.json)   |
| Still · Porcelain     | Composition, mixing, waves, rotation |  293 | 0.000 s | [PNG](../examples/fields/Still.png) · [JSON](../examples/fields/Still.json)     |
| Retro · Cassette      | Bands, bend, feather, angle          |  860 | 1.350 s | [PNG](../examples/fields/Retro.png) · [JSON](../examples/fields/Retro.json)     |
| iOS · Lagoon glass    | Radius, overlap, light, rotation     |  526 | 1.350 s | [PNG](../examples/fields/iOS.png) · [JSON](../examples/fields/iOS.json)         |

Each 1080 × 1080 PNG matched every pixel of the paused WebGL2 canvas and the export preview. All seven CSS outputs embedded the same PNG bytes. In a separate production check, importing each downloaded JSON and reading back the Studio canvas also reproduced the PNG byte for byte. See the [pixel comparisons](review/phase-06/comparisons.json) and [reimport hashes and playback results](review/phase-06/reimport.json).

## Before and after

The first column of screenshots shows the approved Phase 5 Studio with a restored mesh. The new captures show Aurora in Studio and fullscreen, a paused export, and Flow with WebGL2 disabled.

| Viewport             | Phase 5                                        | Phase 6 Studio                                                                         | Detail                                                                                              | Recovery                                           |
| -------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Desktop · 1440 × 900 | [Before](review/phase-05/desktop-recovery.png) | [Light](review/phase-06/desktop-studio.png) · [Dark](review/phase-06/desktop-dark.png) | [Fullscreen](review/phase-06/desktop-fullscreen.png) · [Export](review/phase-06/desktop-export.png) | [Basic mode](review/phase-06/desktop-fallback.png) |
| Tablet · 768 × 1024  | [Before](review/phase-05/tablet-recovery.png)  | [Light](review/phase-06/tablet-studio.png) · [Dark](review/phase-06/tablet-dark.png)   | [Fullscreen](review/phase-06/tablet-fullscreen.png) · [Export](review/phase-06/tablet-export.png)   | [Basic mode](review/phase-06/tablet-fallback.png)  |
| Phone · 390 × 844    | [Before](review/phase-05/phone-recovery.png)   | [Light](review/phase-06/phone-studio.png) · [Dark](review/phase-06/phone-dark.png)     | [Fullscreen](review/phase-06/phone-fullscreen.png) · [Export](review/phase-06/phone-export.png)     | [Basic mode](review/phase-06/phone-fallback.png)   |

## Measured performance

**Flow averaged 44.1 updates per second** in a short live Studio check. Chromium recorded 60 frame changes over 1.361 seconds after ten warm-up frames. The viewport was 1200 × 760 at DPR 1, with 75% quality and a 573 × 365 canvas. The test included a one-pixel readback each frame.

The environment was Linux x86-64 on an AMD EPYC 9V74 host. Chromium 158.0.8127.0 reported nine logical processors and ANGLE Vulkan using SwiftShader software rendering. These measurements apply to this environment. Hardware acceleration and device load can change them considerably.

The table measures the time to render a single 640 × 360 frame and synchronously read back one pixel. Each preset ran six warm-ups and 36 timed draws. Still was explicitly redrawn for this measurement. In Studio it only redraws in response to changes.

| Style   |   Median | 95th percentile |
| ------- | -------: | --------------: |
| Flow    |  8.80 ms |         9.30 ms |
| Sky     | 45.60 ms |        49.30 ms |
| Sunrise | 18.50 ms |        41.80 ms |
| Aurora  | 30.50 ms |        40.70 ms |
| Still   | 19.80 ms |        47.40 ms |
| Retro   |  5.65 ms |         9.80 ms |
| iOS     | 33.60 ms |        76.00 ms |

Sky had the slowest median here. Use **Auto** or 50% for heavier effects. Auto checks the last 18 frame intervals to adjust the maximum preview dimension. Pausing restores the full locked frame. Quality is a local preview setting and never changes output size. Run `npm run measure:fields` after the browser setup in the [verification instructions](../README.md#verify-changes). Compare `test-results/performance/performance.json` with the [recorded run](review/phase-06/performance.json).

## Motion experiment

**48 of 48 frames encoded, decoded and played.** Chromium used WebCodecs H.264 `avc1.42E01E` with a target of 800 kbit/s. The sample is silent, 384 × 216, 24 fps, two seconds, with two keyframes. The 200,208-byte Annex B stream decoded with the requested timestamps from 0 through 1,958,333 microseconds. FFmpeg wrapped the stream in MP4 without re-encoding. The packaged clip played to its end in Chromium with 48 frames. See the [encoder report](review/phase-06/encode-report.json).

To reproduce the developer experiment, install the browser and run the first command below. The optional second command requires a local FFmpeg installation to package the raw stream.

```sh
npm run probe:motion
ffmpeg -framerate 24 -i test-results/encode/flow.h264 -c:v copy -movflags +faststart test-results/encode/flow.mp4
```

The editor remains frontend-only. The sample proves one codec configuration on one browser. Encoder and decoder availability depends on the browser, OS and hardware. Phase 13 still needs a browser-side MP4 container writer, capability checks at the intended resolution, progress and cancellation controls, and longer tests for memory use, frame pacing and playback compatibility. Video export is not yet available in Studio.

## Changes

- `src/fields/` contains the seven original GLSL effects, common palette and noise functions, WebGL2 program cache, presets, clock, live canvas, timeline, capability message and tests. `src/assets/fields/` contains original preset thumbnails.
- `src/editor/design.ts` adds strict version 3 field documents. Linear, Radial, Conic and Mesh retain version 2. Version 1 imports still work. `renderer.ts`, `GradientCanvas.tsx`, `Frame.tsx` and `src/projects/database.ts` share explicit time and seed across previews, exports and project thumbnails.
- `src/editor/Controls.tsx`, `useEditor.ts`, `Actions.tsx`, `Transfer.tsx`, `src/studio/Studio.tsx` and `src/App.tsx` connect the field controls, undo, playback and project actions. Playback ticks stay outside the document history and IndexedDB. Pausing or capturing a frame commits the time.
- `src/styles/fields.css`, `src/main.tsx`, `src/Sections.tsx` and `index.html` update the responsive layout, help and release notes. Package metadata, ESLint, Prettier, the README, style matrix, asset notes and roadmap were updated. No new runtime dependencies were added.
- `scripts/` holds the two local experiments. `tests/e2e/fields.spec.ts`, `examples.spec.ts`, `foundation.spec.ts` and `studio.spec.ts` cover the new and existing workflows. Review captures, reports and the offline examples are included.

## Verification

- The unchanged Phase 5 baseline passed 64 unit tests and 123 browser tests.
- The cleanly extracted project passed **77 unit tests and 141 browser tests**, 218 total. After `npm ci`, `npm run verify` passed formatting, typed lint, strict TypeScript, a production build and 47 Chromium checks at each viewport. The preview ran at `/examples/chromafold-editor/`. Regenerating `dist/` reproduced the packaged build.
- All seven renderers produced the same pixels at 0 and 8,000 ms. At 2,100 ms all six animated styles changed while Still remained identical. A simulated 1.5-second tab suspension held at 1,683 ms through the first resumed frame. A direct pause and resume also held the same position at 1,833 ms.
- On desktop and an emulated phone, scrubbing the Sky timeline by mouse or touch produced one undoable edit. Redo restored the time, ArrowRight advanced one millisecond, and the same frame reached a 1920 × 1080 fullscreen canvas. A shuffled seed could also be undone.
- A forced WebGL context loss and restoration redrew the same Flow pixel hash at 701 ms. With WebGL2 blocked, the capability message appeared and **Use Linear** allowed editing to 212° with working CSS output.
- A playing Flow design froze on Share. The same time and seed reopened from a clean browser profile and a saved project. A tablet recovery test initially reloaded before the draft write completed. It now waits for **Draft saved** before reloading.

Chromium emulated the phone and tablet layouts. Physical GPUs, real mobile devices, Safari, Firefox, assistive technologies and a public GitHub Pages deployment remain untested. Shader arithmetic can vary across GPUs. The styles and presets are original implementations. Exact visual parity with the reference has not been established.

## Approval

- [x] Compare seven paused previews and still exports. Confirm playback resumes without a time jump.
- [x] Record performance, recover a lost context and edit a basic gradient without WebGL2.
- [x] Document the browser encoding experiment and remaining video work.
- [ ] Maintainer approves Phase 6.
- [ ] Maintainer authorizes Phase 7.
