# Write a film

Treat a shot as a function of time. The renderer can ask for frame 197 before frame 0, or draw them in different workers. All modules are ordinary Node ES modules. A film has one default export.

```js
export default {
  id: 'drop-v1', title: 'The drop',
  width: 1920, height: 1080, fps: 30, duration: 2,
  markers: [0.2, 0.8, 1, 1.4],
  draw({ctx, t, width, height}) {
    const y = height * (0.25 + 0.5 * Math.min(t, 1) ** 2)
    ctx.fillStyle = '#13232e'
    ctx.fillRect(0, 0, width, height)
    ctx.beginPath()
    ctx.arc(width / 2, y, Math.min(width, height) * 0.06, 0, Math.PI * 2)
    ctx.fillStyle = '#ff7142'
    ctx.fill()
  }
}
```

Save as `drop/film.mjs`, then run `node bin/kinmotion.mjs render drop/film.mjs`. An agent can also import the functions in [src/index.mjs](../src/index.mjs) from a checkout.

## Contract

- `id` is a short filename component using letters, numbers, underscores and hyphens. `lang` defaults to en. Pass `--lang fr` to choose another language. Store strings separately from animation curves.
- `draw({ctx, t, frame, width, height, duration, fps, id, lang})` paints one frame. It can return a promise. Each frame has a fresh Canvas 2D context. The default background is black. Set `background` to a CSS colour or paint the full canvas. Load images and register fonts once per worker at module scope.
- `t` is absolute time in seconds, equal to frame / fps. Use local time such as `t - 1.2` inside a shot. Define contacts once and use them for both picture and sound. No wall clock, shared frame counters or unseeded randomness. Compute positions from the clock, including secondary motion.
- Use even dimensions, a positive integer cadence and a duration yielding a whole number of frames. A two-second film at 30 fps runs from frame 0 to 59. `--from` and `--to` are seconds rounded to frame boundaries with the end excluded. `frame --at` chooses the nearest frame. The preview limits the longest side to approximately 854 pixels. Anchor positions relative to the canvas to preserve framing.
- A sheet takes 1–60 markers in seconds. Use `--markers 0.1,0.3,1.2` to inspect a transition. Keep a margin for copy and check it in portrait and landscape. The renderer passes the actual requested dimensions to your scene. It leaves layout and reframing to your code.
- The [agent's audio workflow](../skills/kinmotion/references/production.md#voices-and-sound) covers Sound, optional ElevenLabs narration and existing recordings. Keep generation outside `draw` and module initialization. The renderer can load the scene in multiple workers.
- `audio` accepts one local media path relative to the film file, or a language map such as `{ en: 'audio/en.wav', fr: 'audio/fr.wav' }`. Supply a finished mix starting at zero. Short tracks get silence at the end. Long tracks are trimmed. Check the first and last samples and inspect any contact in the encoded movie. Omitting audio creates a silent MP4 with no audio stream.
- `--workers` and `KINMOTION_WORKERS` set a ceiling. By default up to four workers draw frames. Memory availability, CPU count and frame count further limit concurrency. A failed render leaves the previous movie in place. Successful renders replace the same filename. Choose a new id or output directory to keep versions.
- `check` decodes the complete first video and optional audio stream with FFmpeg. Use `--duration`, `--fps`, `--width` and `--height` for constant-rate assertions. Duration here is the decoded frame count divided by fps. Use [review](review.md) to inspect timestamps, colour tags and audio levels.

## Timing helpers

Import [motion.mjs](../src/motion.mjs) from your checkout, as the Signal example does. The functions take seconds or any consistent time unit.

| Helper | Behaviour |
| --- | --- |
| `at(t,a,b)` | Normalized progress from 0 to 1 |
| `ease(t,a,b)`, `out(t,a,b)` | Quintic acceleration and deceleration, or a quick departure with a slow stop |
| `pop(t,a,b,extra)` | A controlled overshoot, followed by a return to 1 |
| `mix(a,b,u)`, `arc([x,y],[x,y],u,dx,dy)` | Linear interpolation, or a path with a chosen midpoint displacement |
| `iris(ctx,x,y,u,draw,{width,height,rim,color})` | Reveal a live second shot inside a growing circle. Specify the dimensions when working in scaled coordinates. |
| `random(seed)` | Returns a repeatable generator. Recreate it per frame or precompute constants. |

## Existing studios

Start with `check`, `review` or `compare` on an existing movie. A studio with its own Canvas renderer can keep that scene function and adapt its arguments. The pixel copy below also works across independent installations of the native Canvas module. Call the local drawing function only. A production worker might consume a queue or send media.

```js
import { draw as original } from './scene.mjs'
export default {
  id:'existing-cut', duration:12, fps:30, width:1080, height:1080,
  draw({ctx,t,width,height,lang}) {
    const frame = original(t,lang,width,height)
    const image = ctx.createImageData(width,height)
    image.data.set(frame.data())
    ctx.putImageData(image,0,0)
    frame.width = 1
  }
}
```

## Portable source kits

Use `sources: ['scene.mjs', 'copy.mjs', 'fonts/LICENSE', 'fonts/face.woff2']` to list extra files relative to the film directory, including rights notices. The entry and all declared audio files are included automatically. Include only redistributable assets. Check file contents for credentials and private information yourself. The allowlist rejects traversal, symbolic links and several sensitive filenames. It does not inspect the contents of arbitrary data.

The ZIP contains a minimal checkout, the npm lockfile and a `REBUILD.txt`. Extract into a fresh folder, inspect the code, install dependencies and run the printed command. The source folder becomes `examples/project/` in that kit. Use relative imports inside it. The bundled engine is available at `../../src/`. Additional external imports, custom npm dependencies and OS fonts are outside this first kit format. Use a project's own packager when it requires them. The in-memory ZIP is intended for small projects.

## Signal

[Scene](../examples/signal/film.mjs) · [Sound effects](../examples/signal/foley.mjs) · [Contact strip](../media/signal-en-1920x1080-30fps-sheet.jpg)

A punctuation mark falls onto a line at 1.13 s. Tension lifts a ribbon, which reveals the orbit. At 4.64 s the orbit folds into a tunnel. The dot lands on the K at 6.33 s and takes its final seat at 8.40 s. Run `node examples/signal/foley.mjs` to rebuild the included stereo track from seeded noise and short physical impacts. Run `node examples/signal/artwork.mjs` to redraw the cover and format examples.
