#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { mkdirSync, copyFileSync, constants, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { check, frame, sheet, render, archive, compare, review, rehearse } from '../src/index.mjs'

const help = `Kinmotion • Local motion design for agents

  kinmotion init <new-directory>
  kinmotion frame <film.mjs> --at 2.4
  kinmotion sheet <film.mjs> [--markers 0.3,1.5,2.4]
  kinmotion preview <film.mjs> [--from 1 --to 2]
  kinmotion render <film.mjs> [--workers 4]
  kinmotion check <movie.mp4> [--width 1920 --height 1080 --fps 30 --duration 10]
  kinmotion review <movie.mp4> [--edit plan.json --cues gestures.json --silent --no-web]
  kinmotion rehearse <plan.json> --fps 30 --duration 10
  kinmotion compare <before.mp4> <after.mp4> [--fps 30 --markers 1,2.5]
  kinmotion archive <film.mjs>

Use --out <directory> for output, --lang <code> for language and --width,
--height or --fps to override the film. Times are seconds. Use trusted modules only.`

const common=['out','lang','width','height','fps']
const valid={
  init:[],frame:[...common,'at'],sheet:[...common,'markers'],
  render:[...common,'workers','from','to'],preview:[...common,'workers','from','to'],
  archive:common, check:['fps','duration','width','height'],
  review:['out','fps','duration','width','height','edit','cues','silent','no-web'],
  rehearse:['out','fps','duration'],compare:['out','fps','markers']
}
async function run(){
  const { positionals,values:o }=parseArgs({
    options:Object.fromEntries([...new Set(Object.values(valid).flat()),'help','version']
      .map(k=>[k,{type:['help','version','silent','no-web'].includes(k)?'boolean':'string'}])),
    allowPositionals:true
  })
  const [cmd,file,second]=positionals
  if(o.version) return JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
  if(!cmd || o.help || cmd==='help') return help
  if(!Object.hasOwn(valid,cmd)) throw Error('Unknown command '+cmd+'. See kinmotion --help')
  if(positionals.length!==(cmd==='compare'?3:2)) throw Error('Missing or extra path. See kinmotion --help')
  for(const key of Object.keys(o)){
    if(!valid[cmd].includes(key)) throw Error('Unexpected option --'+key+' for '+cmd)
    if(['fps','duration','width','height','workers','at','from','to'].includes(key)){
      if(!o[key].trim() || !Number.isFinite(Number(o[key]))) throw Error('Invalid --'+key)
      o[key]=Number(o[key])
    }
  }
  if(o.markers!==undefined) o.markers=o.markers.split(',').map(t=>{
    if(!t.trim() || !Number.isFinite(+t) || +t<0) throw Error('Invalid marker')
    return Number(t)
  })
  switch(cmd){
    case 'init': {
      const dir=resolve(file)
      mkdirSync(dir,{recursive:true})
      const target=resolve(dir,'film.mjs')
      copyFileSync(new URL('../src/starter.mjs',import.meta.url),target,constants.COPYFILE_EXCL)
      return target
    }
    case 'frame': return frame(file,o)
    case 'sheet': return sheet(file,o)
    case 'preview': return render(file,{...o,preview:true})
    case 'render': return render(file,o)
    case 'archive': return archive(file,o)
    case 'check': return JSON.stringify(check(file,o),null,2)
    case 'review': return review({...o,file,web:!o['no-web'],outDir:o.out??'out/review'})
    case 'rehearse': return rehearse({...o,edit:file,outDir:o.out??'out/rehearsal'})
    case 'compare': return compare({...o,before:file,after:second,outDir:o.out??'out/compare'})
  }
}
try {
  console.log(await run())
} catch (error) {
  console.error('Kinmotion: '+error.message)
  process.exitCode=1
}
