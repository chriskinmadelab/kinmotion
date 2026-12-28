---
name: kinmotion
description: "Install, verify and use Kinmotion for animated films in code. Use for first-time setup, motion design, kinetic type, product demos, timed transitions, voice-over, multilingual cuts and visual QA. Works with existing studios. Skip routine video conversion and unrelated web UI work."
---

# Kinmotion

## First use

When asked to install Kinmotion or make a film, handle setup yourself. Follow the [first-run guide](references/setup.md). Resolve paths relative to this skill folder. For a concept or a question, skip installation.

1. Prefer the trusted engine pinned by the project. Otherwise try `node "<skill>/scripts/setup.mjs" --check` once per environment. Skip repeated checks in an already verified session.
2. For a fresh install or a missing engine, run `node "<skill>/scripts/setup.mjs"` with the user's authorization. This works from a standalone skill copy. If only this Markdown file is available, get the full repository from https://github.com/chriskinmadelab/kinmotion and follow its AGENTS.md. Avoid unrelated registry packages.
3. Resolve missing prerequisites and retry. Confirm a decoded H.264 and AAC test before claiming the engine works. Check optional Cinetic separately. Keep the engine outside the film project unless it is already pinned there.
4. Use `node "<skill>/scripts/kinmotion.mjs"` or the verified checkout CLI right away. Keep all film assets and outputs in the user's project. Continue with the brief in the same session. If the brief is missing, ask for the idea.

## Find the right starting point

Read the brief, project instructions, brand assets, local render commands and latest approved cut. Use the user's language. For a revision, identify the exact cut and affected shots. Preserve the original and keep unrelated choices such as timing, voice and wording stable. Check every pose, size and language that reuses the affected drawing.

- **Concept request** — Pitch a first image, one surprising transformation, a sound cue if appropriate, and the final image. Stop at the requested level of detail.
- **Production request** — Work through an inspected render. Keep established tools, formats and source layout. See [production and CLI](references/production.md) for a new Kinmotion project, local commands and delivery checks.
- **Review or repair** — Reproduce the issue at the reported time and adjacent frames. See [motion and continuity](references/motion.md) for a transition study and checks for hands, faces, moving objects and cameras. Compare the same moment before and after the change.

## Establish a direction for this project

In one sentence, name the viewer, what they should understand or want, and what they will see happen. Identify a genuine action, shape or material from the project that could carry the story between shots. Describe how it moves and comes to rest. A paper edge can curl under tension. A machined part can snap to a stop. A single preset would lose that difference.

Use the project's own palette, spacing, type, language, sound and authorized artwork. Study examples for timing and staging. Leave their marks, characters, tracks and visual identity in their source projects. Keep brand decisions in project files so another film can use the same engine with a different look.

## Choose audio

Respect a silent brief, supplied recordings and approved voices on revisions. When new audio is needed, **use Sound by default** for narration, original music and effects if your agent has access to it (`audiogen:generate-audio`).

Use **ElevenLabs** for narration when the user requests it or the project specifies it. Import an approved take, or generate one with the user's authorization in their own account. Keep the choice scoped to the requested track and language. Kinmotion takes local files and includes no ElevenLabs API client or credentials.

If a tool is unavailable, use authorized local audio or label the preview as missing the requested track. Never switch providers or incur charges without authorization. Follow [voices and sound](references/production.md#voices-and-sound) for auditioning, licensing and local mixes.

## Direct the sequence

1. For a new film, write a timed shot list with exact visible copy, framing, visible change, outgoing pose, next shot and optional sound cue. Work backward from a clear last image. Set the duration from the action, reading time and delivery channel.
2. Block the main poses on a contact sheet. Check the viewing order at the intended display size. Give a new idea and a new line of text separate moments to land when they compete for attention.
3. Animate the hardest transition first. Review a short moving excerpt including the approach and recovery. Confirm screen direction, scale, contact and eye line before expanding the sequence.
4. Time motion from absolute seconds and shot-local offsets. Derive related drawings from shared geometry and cue times. Draw any frame independently. Keep language strings and audio cues separate from drawing code. Recompose for each aspect ratio and retime each translation where needed.
5. Watch the encoded result muted, then with any intended sound. Inspect the first and last frames, reading holds, contacts and cuts. Correct the source of a defect and render the affected interval again. Technical checks cannot judge pose, meaning or legibility.

## Hand off

Link the requested outputs and distinguish completed checks from anything still unverified. For a reusable production, record the commands, versions, asset provenance and sound decisions needed to reproduce it. Keep private recordings, account data and credentials out of public examples. Publish, upload or invoke a live production queue only when the user has authorized that action.
