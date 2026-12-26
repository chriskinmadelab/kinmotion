import { zipSync } from 'fflate'
import { fileURLToPath } from 'node:url'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { readFileSync, mkdirSync, writeFileSync, lstatSync, realpathSync } from 'node:fs'
import { project } from './project.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const core=[
  'bin/kinmotion.mjs','src/project.mjs','src/stills.mjs','src/video.mjs','src/durations.mjs',
  'src/worker.mjs','src/index.mjs','src/motion.mjs','src/starter.mjs','src/archive.mjs',
  'src/review.mjs','src/compare.mjs','package.json','package-lock.json','LICENSE',
  'vendor/cinetic/LICENSE',...['review','tempo','study'].map(n=>'vendor/cinetic/scripts/'+n+'.py'),
  ...['pair','review','script'].map(n=>'vendor/cinetic/assets/'+n+'.html')
]

function safeRead(dir, item) {
  if(typeof item!=='string') throw Error('List individual source filenames')
  const parts=item.replaceAll('\\','/').replace(/^\.\//,'').split('/')
  let path=dir
  for (const part of parts) {
    if (!part || part.startsWith('.') || /[:*?"<>|\x00-\x1f]/.test(part) ||
      /^(?:node_modules|dist|out|tmp|cache|__pycache__|credentials)$/i.test(part) ||
      /(?:^|[-_. ])(?:secret|private|token|password|credentials?|api[-_]?key)(?:$|[-_. ])|\.(?:pem|pfx|key|exe|dll)$/i.test(part))
      throw Error('Unsafe archive entry: '+item)
    path=join(path,part)
    if(lstatSync(path).isSymbolicLink()) throw Error('Archive links are disabled: '+item)
  }
  if(!lstatSync(path).isFile() || relative(realpathSync(dir),realpathSync(path)).split(sep)[0]==='..')
    throw Error('Expected a local regular file: '+item)
  return [parts.join('/'),new Uint8Array(readFileSync(path))]
}

// An allowlist, never a project-wide copy. Film code itself must be trusted.
export async function archive(entry,options={}) {
  const p=await project(entry,options)
  const files=Object.create(null)
  const add=(name,bytes)=>{files['kit/'+name]=bytes}
  for(const name of core) add(...safeRead(root,name))
  const audio=typeof p.film.audio==='string'?[p.film.audio]:Object.values(p.film.audio ?? {})
  const sources=p.film.sources ?? []
  if(!Array.isArray(sources)) throw Error('sources must be an array')
  const moduleName=basename(p.file)
  for(const item of new Set([moduleName,...sources,...audio])){
    const [name,data]=safeRead(p.dir,item)
    add('examples/project/'+name,data)
  }
  const cmd=['node bin/kinmotion.mjs render','"examples/project/'+moduleName+'"',
    '--lang',p.spec.lang,'--width',p.spec.width,'--height',p.spec.height,'--fps',p.spec.fps].join(' ')
  add('REBUILD.txt',new TextEncoder().encode('Kinmotion source kit\nUse Node 22.18+ and FFmpeg. Review code before running.\n\nnpm ci --ignore-scripts\n'+cmd+'\n'))
  const dir=resolve(options.out ?? 'out')
  mkdirSync(dir,{recursive:true})
  const target=join(dir,p.name+'-sources.zip')
  writeFileSync(target,zipSync(files,{level:5,mtime:new Date(2026,0,1)}))
  return target
}
