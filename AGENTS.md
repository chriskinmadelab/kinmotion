# Kinmotion for agents

If the user gives you this GitHub link and asks to install Kinmotion or create a film, own the setup through a verified render. Use their language. Read [the skill](skills/kinmotion/SKILL.md) and [first-run guide](skills/kinmotion/references/setup.md). A question or a request for a concept alone needs no installation.

## From a link to a working renderer

1. Reuse an existing trusted checkout or the project's pinned installation. Otherwise use a dedicated, persistent folder outside the user's creative project. Obtain https://github.com/chriskinmadelab/kinmotion with Git or the repository's source ZIP. Never replace a directory, pull over edits or run a remote script through a shell pipe.
2. Check Node.js 22.18+, npm and FFmpeg. Resolve missing prerequisites using the first-run guide. Respect local permissions. Request only the access needed for a blocked step. Do not make the user run commands you can run.
3. In the engine checkout, run `npm run setup`. For an explicit Codex installation, use `npm run setup -- --install-skill` instead. For another compatible agent use `--skills-dir` with its known skills parent. If the agent has no skill directory, read the skill and use the CLI directly.
4. Verify the one-second Signal test reports 30 decoded frames and stereo AAC. For video production or full setup, prepare Cinetic with `npm run setup -- --review` when available. Resolve missing tools and retry. If optional diagnostics remain unavailable, keep the working renderer and disclose the limitation.
5. Give a brief status with the verified CLI path, registration status and optional review result. If the user gave a brief, continue immediately with the film. Otherwise ask for their idea. Keep the checkout in place and the user's work in their project. The installed skill may appear in the next session. The checkout CLI works now.

## Production

Follow the skill for direction, animation, multiformat composition and review. Use the user's approved identity and sources. For new audio, default to Sound when available. For requested ElevenLabs narration, follow the [local audio workflow](skills/kinmotion/references/production.md#voices-and-sound). The demo is a technical test. Deliver the requested film separately. Keep media local unless the user authorizes publication.

## Repository development

For changes to Kinmotion itself, read the existing code, preserve local edits and run `npm test` and `npm run doctor`. Exercise installer changes in a temporary profile, including a second run. Keep setup usable before any npm dependencies are installed. Preserve the MIT notices and font licenses.
