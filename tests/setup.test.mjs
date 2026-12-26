import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const checkout = resolve(import.meta.dirname, '..')
const skill = join(checkout, 'skills/kinmotion')
const setup = join(skill, 'scripts/setup.mjs')

function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'kinmotion profile '))
  t.after(() => rmSync(dir, {recursive:true,force:true}))
  const home = join(dir, 'agent home')
  const env = {...process.env, CODEX_HOME:home, npm_config_offline:'true'}
  delete env.KINMOTION_HOME
  function run(file, ...args) {
    const {status, stdout, stderr, error} = spawnSync(process.execPath, [file,...args],
      {cwd:dir,env,encoding:'utf8',windowsHide:true})
    if (error) throw error
    return { status, log:stdout+stderr }
  }
  return {dir, home, env, run}
}

test('standalone skill checks offline, then uses a supplied installation', t => {
  const { dir, home, env, run } = sandbox(t)
  const copy = join(dir,'copied skill')
  cpSync(skill, copy, {recursive:true})
  const check = join(copy,'scripts/setup.mjs')
  const launch = join(copy,'scripts/kinmotion.mjs')
  env.KINMOTION_HOME = join(dir,'absent')
  assert.match(run(check,'--check').log, /Missing engine/)
  assert.equal(run(launch,'--version').status, 1)
  assert.ok(!existsSync(env.KINMOTION_HOME))
  mkdirSync(env.KINMOTION_HOME)
  writeFileSync(join(env.KINMOTION_HOME,'important'), 'untouched')
  assert.match(run(check).log, /Refusing to replace/)
  env.KINMOTION_HOME = checkout
  const result = run(check,'--check')
  assert.equal(result.status, 0, result.log)
  assert.match(result.log, /30 frames.*stereo AAC/)
  assert.match(run(launch,'--version').log, /^\d+\.\d+\.\d+/)
  assert.ok(!existsSync(home))
})

test('setup opts into Codex, works outside the checkout and keeps customizations', t => {
  const {home, run} = sandbox(t)
  assert.equal(run(setup,'--check','--install-skill').status,1)
  assert.ok(!existsSync(home))
  const first = run(setup,'--install-skill')
  assert.equal(first.status,0,first.log)
  const installed = join(home,'skills/kinmotion')
  const guide = join(installed,'SKILL.md')
  writeFileSync(guide,'custom instructions')
  const second = run(setup,'--install-skill')
  assert.equal(second.status,0,second.log)
  assert.match(second.log,/Already registered/)
  assert.equal(readFileSync(guide,'utf8'),'custom instructions')
  assert.match(run(join(installed,'scripts/kinmotion.mjs'),'--version').log,/^\d+\.\d+\.\d+/)
})

test('an unrelated skills directory is preserved and clearly reported', t => {
  const {dir,home,run}=sandbox(t)
  const parent=join(dir,'other skills')
  const dest=join(parent,'kinmotion')
  mkdirSync(dest,{recursive:true})
  writeFileSync(join(dest,'SKILL.md'),'existing skill')
  const result=run(setup,'--skills-dir',parent)
  assert.equal(result.status,0,result.log)
  assert.match(result.log,/Registration skipped/)
  assert.equal(readFileSync(join(dest,'SKILL.md'),'utf8'),'existing skill')
  assert.ok(!existsSync(join(dest,'scripts')) && !existsSync(home))
})

test('missing FFmpeg prevents registration, optional review is separately checked',t=>{
  const {dir,home,env,run}=sandbox(t)
  const previous=env.FFMPEG
  env.FFMPEG=join(dir,'missing-encoder')
  const failed=run(setup,'--install-skill')
  assert.notEqual(failed.status,0)
  assert.match(failed.log,/FFmpeg unavailable/)
  assert.ok(!existsSync(home))
  if (previous) env.FFMPEG=previous
  else delete env.FFMPEG
  env.CINETIC_BIN=join(dir,'missing tools')
  const review=run(setup,'--review','--install-skill')
  assert.equal(review.status,2)
  assert.match(review.log,/Render verified/)
  assert.match(review.log,/Cinetic needs ffmpeg/)
  assert.ok(existsSync(join(home,'skills/kinmotion/SKILL.md')))
})
