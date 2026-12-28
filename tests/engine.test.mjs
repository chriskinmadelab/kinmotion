import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { unzipSync } from 'fflate'
import {ffmpeg,videoDimensions} from '../src/video.mjs'
import { project, drawFrame, arc, ease, iris, sheet, render, frame, check, archive, compare } from '../src/index.mjs'

const cli=resolve('bin/kinmotion.mjs')
const invoke=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8',stdio:'pipe'}).trim()
const demo='examples/signal/film.mjs'
function folder(t){
  const dir=mkdtempSync(join(tmpdir(),'kinmotion-tests-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('init respects existing files and paths with spaces',t=>{
  const dir=join(folder(t),'shot one')
  const film=invoke('init',dir)
  assert.equal(film,join(dir,'film.mjs'))
  writeFileSync(film,'My original')
  assert.throws(()=>invoke('init',dir))
  assert.equal(readFileSync(film,'utf8'),'My original')
})

test('camera masks and trajectories use the requested frame',async()=>{
  assert.equal(ease(-1),0)
  assert.equal(ease(5),1)
  assert.deepEqual(arc([10,10],[30,10],.5,0,-6),[20,4])
  for(const [width,height] of [[320,180],[240,240],[180,320]]){
    const p=await project(demo,{width,height})
    const a=await drawFrame(p.film,p.spec,111)
    const b=Buffer.from(a.data())
    const ctx=a.getContext('2d')
    iris(ctx,width/2,height/2,.45,()=>{ctx.fillStyle='#ff0000';ctx.fillRect(0,0,width,height)})
    assert.equal(ctx.getImageData(width/2,height/2,1,1).data[0],255)
    await drawFrame(p.film,p.spec,51)
    const c=await drawFrame(p.film,p.spec,111)
    assert.ok(b.equals(c.data()))
    assert.notDeepEqual([...a.data().subarray(0,4)],[...ctx.getImageData(width/2,height/2,1,1).data])
  }
})

test('formats, times and paths are validated', async t=>{
  const out=folder(t)
  await assert.rejects(project(demo,{width:259}),/even/)
  await assert.rejects(project(demo,{lang:'../oops'}),/filename/)
  await assert.rejects(render(demo,{out,from:1,to:1}),/interval/)
  await assert.rejects(frame(demo,{out,at:10}),/range/)
  const opts={out,width:320,height:180}
  assert.ok(existsSync(await frame(demo,{...opts,at:6.33})))
  assert.ok(existsSync(await sheet(demo,{...opts,markers:[.2,1.3,4]})))
})

test('video dimensions ignore FFmpeg hexadecimal stream and codec tags',()=>{
  assert.deepEqual(videoDimensions('Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709/unknown/unknown, progressive), 1920x1080 [SAR 1:1 DAR 16:9], 30 fps'),[1920,1080])
  assert.deepEqual(videoDimensions('Stream #0:0: Video: h264, yuv420p, 320x180, 30 fps'),[320,180])
  assert.deepEqual(videoDimensions('Stream #0:0: Video: h264 (avc1 / 0x1234), yuv420p, 30 fps'),[])
})

test('parallel encoding is ordered, clips use source time, audio is optional', async t=>{
  const out=folder(t)
  const opts={out,width:320,height:180,from:.9,to:1.5}
  const a=await render(demo,{...opts,workers:1})
  const pixels=path=>execFileSync(ffmpeg(),['-v','error','-i',path,'-map','0:v:0','-f','framemd5','-'])
  const sound=path=>execFileSync(ffmpeg(),['-v','error','-i',path,'-map','0:a:0','-c:a','copy','-f','adts','-'])
  const reference=pixels(a),track=sound(a)
  const b=await render(demo,{...opts,workers:3})
  assert.deepEqual(reference,pixels(b),'Decoded frame content or timestamps changed')
  assert.deepEqual(track,sound(b),'Audio packets changed')
  const report=check(b,{duration:.6,width:320,height:180,fps:30})
  assert.equal(report.frames,18)
  assert.match(report.audio,/aac.*48000 Hz, stereo/)
  assert.match(report.video,/SAR 1:1/)
  assert.throws(()=>check(b,{duration:2}),/duration/)
  const mute=await render('src/starter.mjs',{...opts,workers:2})
  assert.equal(check(mute).audio,null)
  const viewer=await compare({before:a,after:mute,outDir:join(out,'compare'),markers:[.1]})
  assert.ok(existsSync(viewer))
})

test('language selects one local mix and the kit includes every declared mix',async t=>{
  const dir=folder(t)
  const entry=join(dir,'film.mjs')
  writeFileSync(entry,`export default {
    id:'voices', duration:1, draw(){},
    audio:{en:'mix-en.wav',fr:'mix-fr.wav'}
  }`)
  // Use two distinct local excerpts of the bundled foley. No provider is needed.
  for(const [lang,start] of [['en','0'],['fr','1']]){
    const file=join(dir,'mix-'+lang+'.wav')
    execFileSync(ffmpeg(),['-v','error','-ss',start,'-i','examples/signal/signal.wav','-t','1',file])
    assert.equal((await project(entry,{lang})).track,file)
  }
  await assert.rejects(project(entry,{lang:'es'}),/Missing audio for es/)
  const zip=unzipSync(readFileSync(await archive(entry,{out:dir,lang:'fr'})))
  for(const name of ['mix-en.wav','mix-fr.wav']){
    assert.deepEqual(Buffer.from(zip['kit/examples/project/'+name]),readFileSync(join(dir,name)))
  }
})

test('archive takes only declared local files',async t=>{
  const out=folder(t)
  const entry=invoke('init',out)
  writeFileSync(join(out,'.env'),'never ship this')
  const zip=unzipSync(readFileSync(await archive(entry,{out})))
  assert.ok(zip['kit/REBUILD.txt'] && zip['kit/examples/project/film.mjs'])
  assert.ok(zip['kit/vendor/cinetic/LICENSE'])
  assert.ok(!Object.keys(zip).some(name=>name.includes('.env')))
  const unsafe=join(out,'unsafe.mjs')
  writeFileSync(unsafe,"export default {id:'unsafe', duration:1, draw(){}, sources:['../outside']}\n")
  await assert.rejects(archive(unsafe,{out}),/Unsafe archive/)
})

test('failed frames terminate workers without replacing the master', {timeout:10000}, async t=>{
  const out=folder(t)
  const input=join(out,'bad.mjs')
  const master=join(out,'bad-en-320x180-30fps.mp4')
  writeFileSync(master,'original')
  for (const failAt of [0,3]) {
    const entry=input.replace('.mjs',failAt+'.mjs')
    writeFileSync(entry,`export default {id:'bad',duration:1,draw({frame}){if(frame>=${failAt})throw Error('Missing layer')}}`)
    await assert.rejects(render(entry,{out,width:320,height:180,workers:failAt===0?2:1}),/Missing layer/)
    assert.equal(readFileSync(master,'utf8'),'original')
    assert.ok(!readdirSync(out).some(name=>name.startsWith('.kinmotion-')))
  }
})

test('failed frame stops an encoder that ignores SIGTERM and does not read input', {skip:process.platform==='win32'}, t=>{
  const out=folder(t)
  const encoder=join(out,'encoder')
  const ready=join(out,'encoder.pid')
  const input=join(out,'bad.mjs')
  const master=join(out,'bad-en-320x180-30fps.mp4')
  writeFileSync(master,'original')
  // An isolated encoder stand-in: the PID is published only after the
  // SIGTERM handler is installed and the partial output has been created.
  writeFileSync(encoder,`#!/usr/bin/env node
const fs=require('node:fs')
process.on('SIGTERM',()=>{})
fs.writeFileSync(process.argv.at(-1),'partial')
fs.writeFileSync(${JSON.stringify(ready)},String(process.pid))
setInterval(()=>{},1000)
`,{mode:0o755})
  writeFileSync(input,`import {existsSync} from 'node:fs'
export default {id:'bad',duration:1,async draw({frame}){
  while(!existsSync(${JSON.stringify(ready)})) await new Promise(r=>setTimeout(r,5))
  if(frame>0) throw Error('Missing layer')
}}
`)
  const run=`import assert from 'node:assert/strict'
import {render} from './src/index.mjs'
await assert.rejects(render(${JSON.stringify(input)},{out:${JSON.stringify(out)},width:320,height:180,workers:1}),/Missing layer/)
`
  let encoderExited=false
  try {
    // A parent-owned deadline prevents regressions from hanging the suite.
    execFileSync(process.execPath,['--input-type=module','-e',run],{
      env:{...process.env,FFMPEG:encoder},stdio:'pipe',timeout:10000,killSignal:'SIGKILL'
    })
    const pid=Number(readFileSync(ready,'utf8'))
    assert.throws(()=>process.kill(pid,0),{code:'ESRCH'})
    encoderExited=true
    assert.equal(readFileSync(master,'utf8'),'original')
    assert.ok(!readdirSync(out).some(name=>name.startsWith('.kinmotion-')))
  } finally {
    if (!encoderExited && existsSync(ready)) {
      try {process.kill(Number(readFileSync(ready,'utf8')),'SIGKILL')} catch(e) {if(e.code!=='ESRCH') throw e}
    }
  }
})

test('skill installation is opt-in and its launcher is usable',t=>{
  const dir=folder(t)
  const install=()=>execFileSync(process.execPath,['bin/install-skill.mjs',dir],{stdio:'pipe'})
  install()
  const guide=join(dir,'kinmotion','SKILL.md')
  const launcher=join(dir,'kinmotion','scripts','kinmotion.mjs')
  assert.match(readFileSync(guide,'utf8'),/CLI launcher/)
  assert.match(execFileSync(process.execPath,[launcher,'--version'],{encoding:'utf8'}),/^\d+\.\d+\.\d+/)
  assert.throws(install)
})
