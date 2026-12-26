# Rehearse, inspect and compare

These commands work on local files. They leave the source movies unchanged. Give each report a dedicated output folder and open its `index.html` in a browser. Keep the report and its input movies in their original relative locations.

The examples use the installed `kinmotion` command. In a checkout, use `node bin/kinmotion.mjs` in its place.

## Compare two cuts

```sh
kinmotion compare before.mp4 after.mp4 --fps 30 --markers 1.5,4,7.25 --out comparisons/pass-2
```

The viewer runs offline. It needs a browser that can decode both movies. All three files must be on the same volume. Playback covers the shorter cut. Match the frame rate and starting time of both cuts for an exact comparison. The time field accepts seconds. Press Return to jump to the nearest frame.

| Action | Control |
| --- | --- |
| Switch between before, after and side by side | A, B, C |
| Play or pause | Space |
| Pause and step by one frame | Left or right arrow |
| Repeat the selected interval | L |
| Inspect a gesture in slow motion | Choose ¼× or ½× |
| Listen to one soundtrack | Choose Audio A, Audio B or Mute |

Markers are cut points in seconds. Choose a segment in the interval menu to jump to its start. Turn on Loop to keep replaying it. Seek outside that interval to return to the whole cut. Frame stepping uses the specified frame rate, which defaults to 30 fps. Playback corrects drift between the two browser decoders. Pause to examine individual frames.

## Optional diagnostics

Rehearsal needs Python 3.10 or later. MP4 review also needs NumPy and a recent FFmpeg distribution containing both `ffmpeg` and `ffprobe`. The rendering binary alone may lack the probe. For example, inside a Python virtual environment with Python 3.11 or later, install NumPy with `python -m pip install numpy`. One tested configuration uses NumPy 2.3.3 and FFmpeg 8.0.1.

Set `PYTHON` to an interpreter executable if the default (`python` on Windows, `python3` elsewhere) is unsuitable. Set `CINETIC_BIN` to the directory containing both media tools if they are outside your PATH. Kinmotion only changes its child processes' environment. These commands do not download dependencies or send media to a service.

## Check reading time before rendering

Save a short edit map as `edit.json`. This example covers a 10-second film at 30 fps.

```json
[
  { "frame": 0, "kind": "copy", "label": "Opening", "line": "Draw a curve.", "readable": 6, "read_until": 76, "carry": "A point of ink" },
  { "frame": 80, "kind": "action", "label": "Trace", "motion": "The point follows the curve" },
  { "frame": 210, "kind": "brand", "label": "Signature", "line": "Kinmotion", "readable": 225, "read_until": 300 }
]
```

```sh
kinmotion rehearse edit.json --fps 30 --duration 10 --out checks/script
```

Start at frame zero and list beats in increasing order. Give each beat a `frame`, a `label` and one of the following kinds — `product`, `action`, `result`, `context`, `effect`, `copy` or `brand`. Give visible text a single `line` and its first legible frame in `readable`. The optional `read_until` marks the first frame after the line disappears. Rehearsal requires at least one visible line. These windows come from the author. Check actual text placement and contrast in the render.

## Review a local MP4

```sh
kinmotion review film.mp4 --out checks/master
```

For a delivery check, add expected values and optional maps. The cue file records contacts you want to inspect. Save it as `cues.json`.

```json
[
  { "frame": 80, "action": "Ink touches the page" },
  { "frame": 225, "action": "Signature settles" }
]
```

```sh
kinmotion review film.mp4 --out checks/final --width 1920 --height 1080 --fps 30 --duration 10 --edit edit.json --cues cues.json
```

By default the web check expects progressive H.264, 4:2:0, limited-range BT.709, square pixels and a 48 kHz stereo AAC track. For a deliberately silent film, pass `--silent`. Use `--no-web` to skip this specific delivery preset and retain the basic checks. If a delivery misses a technical check, Kinmotion reports the errors and the generated page location. A missing dependency, invalid map or decoder failure can prevent report creation.

Open `index.html` and examine the suggested frames, the action immediately before and after each cue, and the final hold. Listen at normal speed and repeat difficult contacts at reduced speed. A peak in a mixed soundtrack can come from the voice or background. Check the original sound stem when a contact is unclear.

| File | What to inspect |
| --- | --- |
| `report.json` | Delivery errors, timestamps, motion changes and optional edit and cue checks |
| `overview.png` and frame strips | Composition, transitions and possible flashes |
| `delta.csv` | Per-frame picture changes and audio levels |
| `pace.json` | Changed areas from pairs of frames 200 ms apart, sampled every 100 ms |

The pace pass skips clips lasting 200 ms or less and clips with fewer than two frames. For cuts longer than 2.6 seconds it excludes the final 1.2 seconds from its editorial summary. A quiet shot can be necessary for reading. Review the pictures before changing the edit.

## Credits

Kinmotion uses a subset of [Cinetic Studio 3.0.0 by Leonxlnx](https://github.com/Leonxlnx/cinetic/tree/ba59853731b5c1a8053fcdc979120f62921ce040/skills/cinetic-studio). The original `review.py`, `tempo.py`, `study.py` and three HTML templates are in [vendor/cinetic](../vendor/cinetic/) with their [MIT license](../vendor/cinetic/LICENSE). Rehearsal and review include this license in each output directory. Keep it alongside redistributed Cinetic reports. The Kinmotion A/B viewer is independent of those scripts.
