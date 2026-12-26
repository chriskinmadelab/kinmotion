# Kinmotion

**Motion design for agents.** Write a scene in JavaScript, draw any frame at any time and export a local MP4. Bring your own art direction, type, characters and sound.

**[▶ Watch Lift-off · 24 seconds](https://chriskinmadelab.github.io/kinmotion/)** · [English](https://chriskinmadelab.github.io/kinmotion/?lang=en) · [Français](https://chriskinmadelab.github.io/kinmotion/?lang=fr)

[![Watch Lift-off, the Kinmotion launch film. A rocket flies past a ringed planet.](media/lift-off.jpg)](https://chriskinmadelab.github.io/kinmotion/)

“Turn this dot into a rocket.” We used Kinmotion to make its own launch film. The red dot becomes a porthole, one line of code speeds up the flight, and the scene unfolds in three formats.

## Render your first film

Use Node.js 22.18+ and npm. Windows x64 gets an FFmpeg binary through npm. On macOS, Linux and other architectures, install FFmpeg with libx264 and AAC on your PATH, or set `FFMPEG` to its executable. The normal renderer needs no account, model, Python, API key or remote service.

```sh
git clone https://github.com/chriskinmadelab/kinmotion.git
cd kinmotion
npm ci --ignore-scripts
npm run sheet
npm run demo
```

These commands render **Signal**, the ten-second example included in the repository. Open `out/signal-en-1920x1080-30fps.mp4`. The example includes original foley, a local font and its license. Render the same scene in a different layout with `node bin/kinmotion.mjs render examples/signal/film.mjs --width 1080 --height 1920`.

<details>
<summary>Preview Signal and download the three example renders</summary>

[![Signal, a dot bouncing from a line into the Kinmotion mark](media/signal.gif)](https://github.com/chriskinmadelab/kinmotion/releases/download/v0.1.0/signal-landscape.mp4)

[Landscape](https://github.com/chriskinmadelab/kinmotion/releases/download/v0.1.0/signal-landscape.mp4) · [Square](https://github.com/chriskinmadelab/kinmotion/releases/download/v0.1.0/signal-square.mp4) · [Portrait](https://github.com/chriskinmadelab/kinmotion/releases/download/v0.1.0/signal-portrait.mp4) · [Read the scene](examples/signal/film.mjs)

</details>

## Work with your agent

Give your coding agent [the skill](skills/kinmotion/SKILL.md) and the project folder. Any agent that can read files and run Node can use the CLI. Agents with native skill discovery can use the full `skills/kinmotion/` directory, including its references.

To install a personal copy for Codex, run `node bin/install-skill.mjs` after setup. It adds a skill under `$CODEX_HOME/skills` or `~/.codex/skills` with a launcher pointing back to this checkout. Keep the checkout in place. If you set CINETIC_BIN at installation, the launcher remembers that local FFmpeg directory as a default. To choose another agent's skills directory, supply its parent path as the first argument. The installer will not overwrite a skill. A standalone copy of the skill provides guidance without installing the engine.

Try asking your agent

> Make a six-second film for this project. Find one detail in our product that can carry the story into the last frame. Show me a contact sheet and a short test of the hardest transition before rendering. Keep the brand files here.

Kinmotion supplies rendering, timing and review tools. The agent writes and revises the drawings. The optional [Cinetic review](docs/review.md) can also inspect an MP4 made in another studio.

## Start a project

```sh
node bin/kinmotion.mjs init out/study
node bin/kinmotion.mjs frame out/study/film.mjs --at 1.0
node bin/kinmotion.mjs sheet out/study/film.mjs --markers 0.1,0.95,1,1.3
node bin/kinmotion.mjs preview out/study/film.mjs --from 0.6 --to 1.5
node bin/kinmotion.mjs render out/study/film.mjs
node bin/kinmotion.mjs check out/pulse-en-1920x1080-30fps.mp4 --duration 3
node bin/kinmotion.mjs archive out/study/film.mjs
```

All commands accept absolute input paths. Render outputs use `out/` under your current working directory by default. Change it with `--out`. Point to a fresh directory for a new revision. For a short command, `npm link` from a checkout makes `kinmotion` available through your npm global bin directory.

![Signal recomposed for landscape, square and vertical delivery](media/formats.png)

| Need | Start here |
| --- | --- |
| Understand timing, layouts, audio, workers and archives | [Film API](docs/film.md) |
| Write a storyboard or fix a moving hand | [Motion and continuity](skills/kinmotion/references/motion.md) |
| Compare cuts, rehearse copy or inspect an encoded movie | [Review guide](docs/review.md) |
| Connect a renderer you already have | [Adapter recipe](docs/film.md#existing-studios) |

## Scope and trust

Film modules are executable JavaScript. Review unfamiliar code before importing it, including for a still or an archive. Archive only files you intend to share. Review reports and images can reveal private project material. Publishing and social posting stay outside the CLI.

This first release targets local 2D Canvas films with integer frame rates and one optional mixed audio input per language. Use `npm test` to exercise rendering, handoff and failure recovery. The first release was tested on Windows x64. Keep Node, fonts and encoder versions pinned when comparing builds.

## Credits and licensing

Kinmotion code and the Signal demo are under [MIT](LICENSE). The optional diagnostic scripts and HTML templates come from [Cinetic Studio](docs/review.md#credits) and retain their [MIT notice](vendor/cinetic/LICENSE). The demo uses [Space Grotesk](examples/signal/fonts/LICENSE) under SIL OFL 1.1. Dependencies retain their respective licenses. FFmpeg binaries are not included in this repository.
