# Production and CLI

## Choose a path

- **Existing studio** — Read its build scripts and identify the approved scene, locked dependencies and safe preview command. Use the existing renderer for edits. Feed any local MP4 to Kinmotion's comparison or review tools. Keep scheduled jobs and publishing workers idle during a local test.
- **Kinmotion project** — Use the project's pinned CLI. In a trusted Kinmotion checkout with dependencies installed, substitute `node bin/kinmotion.mjs` for `kinmotion` below. The film in `examples/signal/film.mjs` is a working starting point for the API.
- **Skill only** — These instructions travel independently of the engine. Look for an existing installation or the project's documented setup. Avoid fetching an unrelated package based on the command name. If the engine is unavailable, the storyboard, motion study and source review still apply.

## Make a shot test

Work in a fresh directory for a new project. This example tests a three-second film with a contact at 1.2 s. Run `kinmotion init study` once. Replace the starter scene in `study/film.mjs` with the [handoff exercise](motion.md) or your project's scene before drawing the sheet.

```sh
kinmotion sheet study/film.mjs --markers 0.25,0.8,1.2,1.5,2.4 --out out/poses
kinmotion frame study/film.mjs --at 1.2 --out out/contact
kinmotion preview study/film.mjs --from 0.7 --to 2.2 --out out/test
```

Use markers in seconds, including the moment just before a contact and the first settled pose. Pick an output directory per version to preserve the previous cut.

The film module exports a default object with `id`, `title`, `width`, `height`, `duration` in seconds, `fps`, `markers` and `draw({ctx, t, width, height, frame, fps, duration, lang})`. For an approved mix, set `audio` to a file relative to the film module such as `'mix.wav'` or a map like `{ en: 'mix-en.wav', es: 'mix-es.wav' }`. Use the passed dimensions to compose each frame. Choose even dimensions and a whole number of frames. Keep the final pose readable before the end time. At 30 fps a three-second cut ends on frame 89.

Keep particle positions, noise and texture independent of render order. Use a seed per object and derive changes from time. Avoid state accumulated by the previous frame. Precompute expensive immutable assets once per worker. Pin fonts with their licenses and check actual glyph widths, especially after translation.

## Time sound and text

For narration, mark the spoken groups from the recording in each language. Place the copy where it can be read without covering the action. Record when a line is fully readable, including the time lost to animation. If text arrives by phrase, test the phrases individually as well as the completed line.

Where sound is intended, select a few contacts worth hearing. Trim or offset each effect so its audible attack reaches the target frame. For example, an attack 80 ms into a file belongs at a track offset of 1.12 s for a contact at 1.20 s. Listen at normal speed and half speed. Compare with the isolated effect if voice or music masks the hit. Preserve separate source tracks and a mix recipe when permitted. A silent cut can be intentional.

## Render, compare and check

```sh
kinmotion render study/film.mjs --out out/v2
kinmotion check out/v2/handoff-en-1280x720-30fps.mp4
kinmotion compare out/v1/handoff-en-1280x720-30fps.mp4 out/v2/handoff-en-1280x720-30fps.mp4 --fps 30 --markers 0.8,1.2,1.5 --out out/compare
kinmotion archive study/film.mjs --out out/source
```

Use the actual output paths. The comparison assumes an earlier cut under `out/v1`. Compare matched frames, using one audio reference. If timings changed, align by gesture and document the offset. Decode the exported media, confirm duration, frame count, aspect ratio, color, cadence and expected audio tracks. Listen for clipping, missing tails and drift. Test the final frame on a small display.

### Optional Cinetic diagnostics

Use the repository's `docs/review.md` for prerequisites and edit-map format. For a prepared edit map and an encoded film, the two commands serve different stages.

```sh
kinmotion rehearse edit.json --fps 30 --duration 3 --out out/rehearsal
kinmotion review master.mp4 --out out/review
```

Inspect the HTML and the reported frames even when a delivery check fails. Verify whether the flagged property applies to the intended channel. Check low-motion intervals for reading holds, spikes for accidental cuts or caption changes, and sound offsets against isolated tracks. Avoid adding motion just to raise a score. Keep local HTML viewers alongside the media they reference.

## Prove the handoff

Inspect the source archive's contents. Include the scene code, project assets that may be redistributed, dependency versions, licenses, and build instructions. Exclude credentials, private prompts, account identifiers, dependencies already available via a lockfile and temporary files. Rebuild in a clean location using only the documented dependencies. Compare duration, sample frames and sound. Claim exact reproducibility only after a byte comparison.
