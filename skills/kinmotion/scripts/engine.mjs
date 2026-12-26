// This directory also travels on its own when an agent copies just the skill.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const binding = new URL('./engine.local.json', import.meta.url)
const saved = existsSync(binding) ? JSON.parse(readFileSync(binding, 'utf8')) : {}
const bundled = fileURLToPath(new URL('../../../', import.meta.url))
const inRepo = join(bundled, 'skills', 'kinmotion', 'scripts') === import.meta.dirname &&
  existsSync(join(bundled, 'bin/kinmotion.mjs'))

export const engine = resolve(inRepo ? bundled : process.env.KINMOTION_HOME ||
  saved.root || join(homedir(), '.local', 'share', 'kinmotion'))
export const cli = join(engine, 'bin', 'kinmotion.mjs')

for (const name of ['CINETIC_BIN', 'FFMPEG', 'PYTHON']) {
  if (saved[name]) process.env[name] ??= saved[name]
}
