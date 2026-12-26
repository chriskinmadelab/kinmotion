#!/usr/bin/env node
// Keep the first run usable before npm has installed any dependencies.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { cli, engine } from './engine.mjs'

const origin = 'https://github.com/chriskinmadelab/kinmotion.git'
const usage = `node setup.mjs [--check] [--review] [--install-skill | --skills-dir <parent>]
  Default          Prepare the engine and test an audiovisual render.
  --check          Test only. No clone, installation or profile changes.
  --review         Also prepare and test optional Cinetic diagnostics.
  --install-skill  Register the skill for Codex after a successful render.
  --skills-dir     Register under another agent's skills directory instead.`

function run(file, args, options = {}) {
  const result = spawnSync(file, args, { windowsHide: true, stdio: 'inherit', ...options })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error('Command failed: ' + file + ' ' + args[0])
}

function checkout(check) {
  if (!existsSync(cli)) {
    if (check) throw Error('Missing engine. Run setup without --check.')
    if (existsSync(engine) && readdirSync(engine).length)
      throw Error('Refusing to replace files in ' + engine + '. Set KINMOTION_HOME to a dedicated checkout.')
    mkdirSync(dirname(engine), { recursive: true })
    console.log('Cloning ' + origin + ' into ' + engine)
    run('git', ['clone', '--', origin, engine])
  }
  const pkg = JSON.parse(readFileSync(join(engine, 'package.json'), 'utf8'))
  if (pkg.name !== 'kinmotion' || !existsSync(join(engine, 'package-lock.json')) ||
      !existsSync(join(engine, 'bin/verify-setup.mjs'))) {
    throw Error('Expected a Kinmotion checkout with setup support. Check KINMOTION_HOME. Existing files were kept.')
  }
  return pkg
}

function installDependencies(pkg, check) {
  const modules = join(engine, 'node_modules')
  const ready = Object.entries(pkg.dependencies).every(([name, version]) => {
    const file = join(modules, name, 'package.json')
    return existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).version === version
  })
  if (ready) return
  if (check) throw Error('Missing or outdated dependencies. Run setup without --check.')
  console.log('Installing locked Kinmotion dependencies in ' + engine)
  const args = ['ci', '--ignore-scripts', '--include=optional', '--no-audit', '--no-fund']
  // npm.cmd is a shell script. Invoke npm's JS entry on Windows so paths
  // with spaces or shell metacharacters never have to be interpolated.
  const npm = process.env.npm_execpath || join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')
  if (existsSync(npm)) run(process.execPath, [npm, ...args], { cwd: engine })
  else if (process.platform !== 'win32') run('npm', args, { cwd: engine })
  else throw Error('Run npm run setup from the Kinmotion checkout with npm installed.')
}

function main() {
  const { values: flags } = parseArgs({options: {
    help: { type: 'boolean' }, check: { type: 'boolean' }, review: { type: 'boolean' },
    'install-skill': { type: 'boolean' }, 'skills-dir': { type: 'string' }
  }})
  if (flags.help) return console.log(usage)
  const parent = flags['skills-dir']
  const install = flags['install-skill'] || parent !== undefined
  if ((flags.check && install) || (parent !== undefined && (!parent.trim() || flags['install-skill'])))
    throw Error(usage)
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || major === 22 && minor < 18) throw Error('Install Node.js 22.18+ and npm first.')
  const pkg = checkout(flags.check)
  installDependencies(pkg, flags.check)
  const result = spawnSync(process.execPath, [join(engine, 'bin/verify-setup.mjs'),
    ...(flags.check ? ['--check'] : []), ...(flags.review ? ['--review'] : [])],
    { windowsHide:true, stdio:'inherit', cwd:engine })
  if (result.error) throw result.error
  if (flags.review && result.status === 2) process.exitCode = 2
  else if (result.status !== 0) throw Error('Render verification failed. No skill was installed.')
  console.log('CLI: node "' + cli + '"')
  if (install) {
    const target = parent ? resolve(parent) : undefined
    run(process.execPath, [join(engine, 'bin/install-skill.mjs'), '--if-missing', ...(target ? [target] : [])])
  }
}

try { main() }
catch (error) {
  console.error('Kinmotion setup: ' + error.message)
  process.exitCode = 1
}
