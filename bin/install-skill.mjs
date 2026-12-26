#!/usr/bin/env node
// Opt-in copy for agents with a directory of SKILL.md packages.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'

const root=resolve(import.meta.dirname,'..')
const source=join(root,'skills','kinmotion')
const defaultHome=process.env.CODEX_HOME || join(homedir(),'.codex')
const keep=process.argv[2]==='--if-missing'
const parent=resolve(process.argv[keep?3:2] ?? join(defaultHome,'skills'))
const dest=join(parent,'kinmotion')
if (keep && existsSync(dest)) {
  const binding=join(dest,'scripts','engine.local.json')
  const same=existsSync(binding) &&
    JSON.parse(readFileSync(binding,'utf8')).root===root &&
    existsSync(join(dest,'SKILL.md')) && existsSync(join(dest,'scripts','kinmotion.mjs'))
  console.log((same?'Already registered at ':'Preserved existing directory at ')+dest)
  if(!same)console.log('Registration skipped. Use the verified checkout CLI for this session.')
  process.exit(0)
}
if (existsSync(dest)) throw Error('A skill already exists at '+dest+'. Keep it or back it up before installing.')
if (!existsSync(join(root,'node_modules','@napi-rs','canvas'))) throw Error('Run npm ci --ignore-scripts in the checkout first.')
mkdirSync(parent,{recursive:true})
cpSync(source,dest,{recursive:true,errorOnExist:true,force:false})
const settings = {root}
for(const name of ['CINETIC_BIN','FFMPEG','PYTHON']){
  const value=process.env[name]
  if(value) settings[name]=name==='CINETIC_BIN'||/[\\/]/.test(value)?resolve(value):value
}
writeFileSync(join(dest,'scripts','engine.local.json'),JSON.stringify(settings,null,2)+'\n',{flag:'wx'})
const guide=join(dest,'SKILL.md')
const body=readFileSync(guide,'utf8').replaceAll('\r\n','\n').replace('# Kinmotion\n',
  '# Kinmotion\n\nThis installation includes a CLI launcher. If the project has no pinned Kinmotion engine, run '+
  '`node "<this skill directory>/scripts/kinmotion.mjs" --help` from the project. Resolve the skill directory from this file. Keep film assets and outputs in the project.\n')
writeFileSync(guide,body)
console.log(dest)
