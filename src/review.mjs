// Optional diagnostics. The renderer does not need Python, NumPy or ffprobe.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { basename, delimiter, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'

const vendor = resolve(import.meta.dirname, '../vendor/cinetic')
const script = name => join(vendor, 'scripts', name + '.py')
const run = promisify(execFile)

function positive(value, name) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) throw Error(`Supply a positive ${name}.`)
  return String(n)
}

async function input(file, label) {
  if (!file || !(await stat(file).catch(() => null))?.isFile()) {
    throw Error(`Expected a local ${label} file. Received ${file ?? 'no path'}.`)
  }
  return resolve(file)
}

async function directory(path, type, source) {
  if (!path) throw Error('Provide a dedicated output directory with --out.')
  const out = resolve(path)
  await mkdir(out, { recursive: true })
  const marker = join(out, '.kinmotion-review.json')
  const id = JSON.stringify({ type, source: basename(source) })
  const entries = await readdir(out, { withFileTypes: true })
  if (entries.length === 0) await writeFile(marker, id, { flag: 'wx' })
  else if (entries.some(file => !file.isFile()) || await readFile(marker, 'utf8').catch(() => '') !== id) {
    throw Error(`Choose a dedicated ${type} folder. Existing output at ${out} belongs to another task.`)
  }
  await copyFile(join(vendor, 'LICENSE'), join(out, 'LICENSE'))
  return out
}

async function tools(media) {
  const env = { ...process.env, PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }
  if (env.CINETIC_BIN) {
    const key = Object.keys(env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH'
    env[key] = [resolve(env.CINETIC_BIN), env[key]].filter(Boolean).join(delimiter)
  }
  const python = reviewPython()
  const options = { env, windowsHide: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  const call = (cmd, ...args) => run(cmd, args, options)
  try {
    await call(python, '-c', 'import sys; sys.exit(sys.version_info < (3, 10))')
  } catch {
    throw Error('Cinetic requires Python 3.10 or later. Set PYTHON to the interpreter path.')
  }
  if (media) {
    try { await call(python, '-c', 'import numpy') }
    catch { throw Error(`Install NumPy in the interpreter selected by PYTHON (${python}).`) }
    for (const tool of ['ffmpeg', 'ffprobe']) {
      try { await call(tool, '-version') }
      catch { throw Error(`Cannot run ${tool}. Add both FFmpeg tools to PATH or set CINETIC_BIN to their directory.`) }
    }
  }
  return {
    probe: file => call('ffprobe', '-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=duration,nb_frames', '-of', 'json', file),
    execute: (name, ...args) => call(python, script(name), ...args)
  }
}

export const venvPython = resolve(import.meta.dirname, '../.venv-cinetic',
  process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
export function reviewPython() {
  return process.env.PYTHON || (existsSync(venvPython) ? venvPython :
    process.platform === 'win32' ? 'python' : 'python3')
}

/** Rehearse a Cinetic edit map before committing to a render. */
export async function rehearse({ edit, outDir, fps, duration }) {
  const plan = await input(edit, 'edit map')
  const rate = positive(fps, 'frame rate'), seconds = positive(duration, 'duration')
  const { execute } = await tools(false)
  const out = await directory(outDir, 'rehearsal', plan)
  await execute('review', '--plan', plan, '--html', '--out', out, '--fps', rate, '--seconds', seconds)
  return join(out, 'index.html')
}

/** Review a local MP4. A failed master still has a report for the editor. */
export async function review({ file, outDir, width, height, fps, duration, edit, cues, web = true, silent = false }) {
  const movie = await input(file, 'movie')
  const args = [movie, '--html', '--auto', '--radius', '3']
  if (width != null || height != null) {
    args.push('--size', positive(width, 'width') + 'x' + positive(height, 'height'))
  }
  if (fps != null) args.push('--fps', positive(fps, 'frame rate'))
  if (duration != null) args.push('--seconds', positive(duration, 'duration'))
  if (edit) args.push('--launch', '--edit', await input(edit, 'edit map'))
  if (cues) args.push('--cues', await input(cues, 'cue map'))
  if (web) args.push('--web')
  if (silent) args.push('--silent')

  const { execute, probe } = await tools(true)
  const { streams } = JSON.parse((await probe(movie)).stdout)
  if (!streams.length) throw Error('No video stream found in ' + movie)
  const out = await directory(outDir, 'review', movie)
  const index = join(out, 'index.html')
  args.push('--out', out)

  // Tempo compares frames 200 ms apart. Very short clips can still be checked.
  const length = Number(streams[0].duration)
  const pace = join(out, 'pace.json')
  if (length <= 0.2 || Number(streams[0].nb_frames) < 2) {
    await unlink(pace).catch(err => { if (err.code !== 'ENOENT') throw err })
  } else {
    const tmp = join(out, `pace-${randomUUID()}.json`)
    const tail = length > 2.6 ? 1.2 : 0
    await execute('tempo', movie, '--out', tmp, '--tail', String(tail))
    const [stats] = JSON.parse(await readFile(tmp, 'utf8'))
    await rename(tmp, pace)
    const frames = [...stats.inspect, stats.strongest].map(w => String(Math.round((w.first + w.last) / 2)))
    args.push('--frame', ...new Set(frames))
  }
  try {
    await execute('review', ...args)
  } catch (error) {
    // review.py writes a complete report and prints its summary for validation issues.
    // A runtime error instead writes to stderr. Never use a previous report in that case.
    if (error.code !== 1 || !error.stdout?.trim()) throw error
    const { errors } = JSON.parse(await readFile(join(out, 'report.json'), 'utf8'))
    if (!errors?.length) throw error
    throw Error(`Review flagged ${errors.length} issue(s). Open ${index}\n${errors.join('\n')}`)
  }
  return index
}
