#!/usr/bin/env node
// Opt-in copy for agents with a directory of SKILL.md packages.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const root=resolve(import.meta.dirname,'..')
const source=join(root,'skills','kinmotion')
const defaultHome=process.env.CODEX_HOME || join(homedir(),'.codex')
const parent=resolve(process.argv[2] ?? join(defaultHome,'skills'))
const dest=join(parent,'kinmotion')
if (existsSync(dest)) throw Error('A skill already exists at '+dest+'. Keep it or back it up before installing.')
if (!existsSync(join(root,'node_modules','@napi-rs','canvas'))) throw Error('Run npm ci --ignore-scripts in the checkout first.')
mkdirSync(parent,{recursive:true})
cpSync(source,dest,{recursive:true,errorOnExist:true,force:false})
const launcher=join(dest,'scripts','kinmotion.mjs')
mkdirSync(join(dest,'scripts'),{recursive:true})
const url=pathToFileURL(join(root,'bin','kinmotion.mjs')).href
const tools = process.env.CINETIC_BIN
const setup = tools ? 'process.env.CINETIC_BIN ??= '+JSON.stringify(resolve(tools))+'\n' : ''
writeFileSync(launcher,setup+'await import('+JSON.stringify(url)+')\n',{flag:'wx'})
const guide=join(dest,'SKILL.md')
const body=readFileSync(guide,'utf8').replaceAll('\r\n','\n').replace('# Kinmotion\n',
  '# Kinmotion\n\nThis installation includes a CLI launcher. If the project has no pinned Kinmotion engine, run '+
  '`node "<this skill directory>/scripts/kinmotion.mjs" --help` from the project. Resolve the skill directory from this file. Keep film assets and outputs in the project.\n')
writeFileSync(guide,body)
console.log(dest)
