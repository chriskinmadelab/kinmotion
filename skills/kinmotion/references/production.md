# Production and CLI

## Choose a path

- **Existing studio** — Read its build scripts and identify the approved scene, locked dependencies and safe preview command. Use the existing renderer for edits. Feed any local MP4 to Kinmotion's comparison or review tools. Keep scheduled jobs and publishing workers idle during a local test.
- **Kinmotion project** — Use the project's pinned CLI. In a trusted Kinmotion checkout with dependencies installed, substitute `node bin/kinmotion.mjs` for `kinmotion` below. The film in `examples/signal/film.mjs` is a working starting point for the API.
- **Skill only** — Follow [first use](setup.md) to locate or install the engine and verify an audiovisual render. If installation is blocked, continue with the storyboard, motion study and source review. Report any render that remains unverified.

## Make a shot test

Work in a fresh directory for a new project. This example tests a three-second film with a contact at 1.2 s. Run `kinmotion init study` once. Replace the starter scene in `study/film.mjs` with the [handoff exercise](motion.md) or your project's scene before drawing the sheet.

```sh
kinmotion sheet study/film.mjs --markers 0.25,0.8,1.2,1.5,2.4 --out out/poses
kinmotion frame study/film.mjs --at 1.2 --out out/contact
kinmotion preview study/film.mjs --from 0.7 --to 2.2 --out out/test
```

Use markers in seconds, including the moment just before a contact and the first settled pose. Pick an output directory per version to preserve the previous cut.

The film module exports a default object with `id`, `title`, `width`, `height`, `duration` in seconds, `fps`, `markers` and `draw({ctx, t, width, height, frame, fps, duration, lang})`. Use the passed dimensions to compose each frame. Choose even dimensions and a whole number of frames. Keep the final pose readable before the end time. At 30 fps a three-second cut ends on frame 89.

Keep particle positions, noise and texture independent of render order. Use a seed per object and derive changes from time. Avoid state accumulated by the previous frame. Precompute expensive immutable assets once per worker. Pin fonts with their licenses and check actual glyph widths, especially after translation.

## Voices and sound

Choose a source for each track. Preserve approved takes and intentional silence. For new narration, original music and effects, use **Sound** (`audiogen:generate-audio`) by default when available. If it is unavailable, tell the user which track is missing. You can keep working with local recordings or a silent preview. A request for an ElevenLabs voice leaves the other tracks unchanged.

### Optional ElevenLabs narration

1. **Start with a file if you have one.** An approved local take needs no login. For a new take, use the user's own ElevenLabs account only when authorized. Confirm the script can be sent there and that any credit use is within scope. Kinmotion does not provide a key, account or API client.
2. **Audition a sentence.** Include a name or acronym and listen at normal speed. Compare voices at similar levels. Keep pronunciation hints in the synthesis script and the public spelling in captions. For a correction, replace only the affected phrase.
3. **Save the take locally.** In ElevenLabs Text to Speech, [download the audio](https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/how-do-i-download-generated-files-from-text-to-speech) as WAV or MP3. If the agent cannot use the site, ask for the exported file. Keep credentials out of prompts, code, logs and archives.
4. **Check rights before delivery.** The ElevenLabs free plan excludes commercial use. For a commercial release, generate the take under terms that cover the intended use. Check [current licensing and attribution terms](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform). Record any restrictions alongside the take.

### Attach the finished mix

Use the project's audio tools to mix the selected voice, music and effects from time zero. If the voice is the only track, a timed recording can be the entire mix. Keep one local file per language beside the scene or in a subfolder. Add this property to the film's default export, using paths relative to `film.mjs`.

```js
audio: { en: 'audio/mix-en.wav', fr: 'audio/mix-fr.wav' },
```

Render with `kinmotion render study/film.mjs --lang fr` or `--lang en`. For one mix shared by all cuts, use `audio: 'audio/mix.wav'`. Omit `audio` for silence. Rendering reuses the saved file without contacting a voice service. Check the last word in the export because the renderer trims audio to the film duration.

**Before sharing a source kit**, check every language. The archive includes every file declared in `audio`, even when you render only one language. Keep private takes and mixes out of public kits.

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
