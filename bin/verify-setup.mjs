#!/usr/bin/env node
// Run the actual render pipeline in a fresh directory, even on repeat setup.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { review, reviewPython, venvPython } from '../src/review.mjs'

const root = resolve(import.meta.dirname, '..')
const quiet = { windowsHide: true, stdio: 'pipe', encoding: 'utf8' }

function prepareReview(check) {
  for (const name of ['ffmpeg', 'ffprobe']) {
    const exe = process.env.CINETIC_BIN ? resolve(process.env.CINETIC_BIN, name) : name
    try { execFileSync(exe, ['-version'], quiet) }
    catch { throw Error('Cinetic needs ' + name + '. Add the full FFmpeg tools to PATH or set CINETIC_BIN.') }
  }
  const python = reviewPython()
  let minor
  try {
    minor = Number(execFileSync(python, ['-c',
      'import sys; print(sys.version_info.minor); sys.exit(sys.version_info < (3,10))'], quiet))
  } catch { throw Error('Cinetic needs Python 3.10+ with venv support. Check PYTHON.') }
  try { execFileSync(python, ['-c', 'import numpy'], quiet); return }
  catch {
    if (check || process.env.PYTHON) {
      throw Error('NumPy missing in ' + python + '. Run setup --review without a PYTHON override to prepare a local environment.')
    }
  }
  const venv = join(root, '.venv-cinetic')
  const visible = { windowsHide: true, stdio: 'inherit' }
  if (!existsSync(venvPython)) {
    if (existsSync(venv)) throw Error('Incomplete environment at ' + venv + '. Set PYTHON to a working interpreter.')
    execFileSync(python, ['-m', 'venv', venv], visible)
  }
  execFileSync(venvPython, ['-m', 'pip', 'install', '--only-binary=:all:',
    minor === 10 ? 'numpy==2.2.6' : 'numpy==2.3.3'], visible)
}

async function verify(out) {
  const { render, check } = await import('../src/index.mjs').catch(error => {
    throw Error('Cannot load Kinmotion. Check native Canvas for this Node/OS and reinstall with npm ci --ignore-scripts --include=optional. ' + error.message)
  })
  const { ffmpeg } = await import('../src/video.mjs')
  try { execFileSync(ffmpeg(), ['-version'], quiet) }
  catch { throw Error('FFmpeg unavailable. Install FFmpeg with libx264 and AAC, or set FFMPEG to its executable.') }

  const size = {width:320,height:180,fps:30}
  const movie = await render(join(root, 'examples/signal/film.mjs'),
    {...size, from:0.6, to:1.6, workers:1, out})
  const result = check(movie, {...size, duration:1})
  if (!/h264/i.test(result.video) || !/aac.*48000 Hz, stereo/i.test(result.audio || ''))
    throw Error('The render did not produce H.264 and 48 kHz stereo AAC.')
  console.log('Render verified: 30 frames, 320x180, H.264 and stereo AAC.')
  if (process.argv.includes('--review')) {
    try {
      prepareReview(process.argv.includes('--check'))
      await review({...size, file:movie, duration:1, outDir:join(out,'review')})
      console.log('Cinetic review verified.')
    } catch (error) {
      console.error('Optional review unavailable: ' + error.message)
      // The verified renderer can still be registered. Signal partial success.
      process.exitCode = 2
    }
  } else console.log('Optional Cinetic diagnostics skipped. Use --review to test them.')
}

const out = mkdtempSync(join(tmpdir(), 'kinmotion-setup-'))
try { await verify(out) }
catch (error) {
  console.error('Kinmotion: ' + error.message)
  process.exitCode = 1
} finally {
  rmSync(out, { recursive:true, force:true })
}
