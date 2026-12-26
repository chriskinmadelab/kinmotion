# First run and recovery

Handle the following steps for the user. Keep their project separate from the engine. Only install software when the requested task authorizes it and the environment permits it. Use a user-local or project-approved toolchain. Do not change global policies, grant yourself privileges or disable integrity checks.

## Find or acquire the engine

- Respect a trusted project pin. Use the project's own instructions for its engine. If a pinned version predates setup, use its documented CLI and test a short render. Keep any newer checkout separate.
- **Repository link** — Check for an existing engine or `KINMOTION_HOME`. Otherwise clone `https://github.com/chriskinmadelab/kinmotion.git` into an unused persistent folder such as `~/.local/share/kinmotion`. If Git is unavailable, fetch and inspect the source ZIP from that same repository, extract it and use its package root. Work from the directory containing the engine's `package.json`.
- **Copied skill** — Keep the entire folder including `scripts/` and `references/`. Run `node "<skill>/scripts/setup.mjs"`. The scripts use the enclosing Kinmotion checkout, then `KINMOTION_HOME`, a saved installation, or the default directory above. Only setup can clone a missing engine. An existing nonempty folder is preserved. To use a checkout elsewhere, set `KINMOTION_HOME` to its absolute root for subsequent commands.
- **Offline** — Reuse a local checkout. Run `npm run doctor` or `node "<skill>/scripts/setup.mjs" --check`. With a populated npm cache, setup also works with `npm_config_offline=true`. If source or dependencies are missing, report exactly what is unavailable and continue any feasible planning work.

## Resolve prerequisites

Use the operating system's trusted package manager or official distributions, within the user's authorization. Inspect installed versions before making changes and recheck after installation. Keep a working system Node in place when using a project version manager.

| Check | How to resolve it |
| --- | --- |
| `node --version` and `npm --version` | Select Node 22.18+ with npm. Prefer an existing version manager or the official Node.js LTS distribution. |
| Git, for a standalone first clone | Install Git if permitted or use the official source ZIP and set `KINMOTION_HOME`. |
| FFmpeg with libx264 and AAC | Windows x64 receives the render binary through locked npm dependencies. On other platforms use an installed full FFmpeg build, or install one through the system's package manager. Set `FFMPEG` to the executable if absent from PATH. |
| Optional Cinetic diagnostics | Provide Python 3.10+ with venv support, NumPy and recent FFmpeg **and ffprobe**. Check both tools with `-version`. Set `CINETIC_BIN` to their directory and `PYTHON` to a prepared interpreter if needed. |

For a permitted install, common package names are `ffmpeg` and `python` on Homebrew, `ffmpeg`, `python3` and `python3-venv` on Debian or Ubuntu. On Windows check the installed Python interpreter and look for a full FFmpeg distribution with ffprobe. Use the actual installed paths. A render-only binary may be enough for a film while review is pending.

## Prepare and verify

- From the checkout, run `npm run setup`. The equivalent command without npm scripts is `node skills/kinmotion/scripts/setup.mjs`. For a fresh install it runs `npm ci --ignore-scripts --include=optional` in the engine directory. This replaces dependencies there when absent or outdated. Never run this in the user's creative project.
- To register a skill when requested, add `-- --install-skill` to the npm command for Codex or `-- --skills-dir "/absolute/skills/parent"` for a compatible agent. Pass these flags directly to the Node script without the extra separator. Use the agent's real skills location. A copied skill already in that location needs no second copy. Never overwrite an existing registration. If setup reports a preserved directory, use the verified CLI directly and explain which skill remains active.
- Use `npm run setup -- --review` to test Cinetic on a real clip. If the default Python lacks NumPy, this may create an isolated `.venv-cinetic` in the engine checkout and install a NumPy wheel there. It leaves an explicit `PYTHON` environment unchanged. Set tool paths **before** registering the skill to retain them in its local binding.
- For a check without installing packages use `npm run doctor` or `npm run doctor -- --review`. The test renders one second of Signal at 320 × 180, decodes all 30 frames, checks the audio and removes its temporary media. A version number alone cannot confirm a working encoder.
- Exit code 2 with “Optional review unavailable” means the renderer works and registration can proceed. Correct the reported prerequisite and retest review. A failed render prevents registration.
- If native Canvas fails, verify the OS, CPU architecture and Node version. In a dedicated checkout reinstall the lockfile with `npm ci --ignore-scripts --include=optional` before retrying. For network or permission failures, keep the working files and state the specific blocked step. Do not guess credentials or alternate registries.

## Start the actual film

Use `node "<engine>/bin/kinmotion.mjs"` from the creative project, or the skill's `scripts/kinmotion.mjs` launcher. Do not assume a global command. Use the [production guide](production.md) for a contact sheet, test excerpt, master, comparison and QA. Keep references and intermediate renders local. Record the engine version and any missing checks with the result.
