import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { availableParallelism, freemem } from 'node:os'
import { Worker } from 'node:worker_threads'
import { project, positive, clip } from './project.mjs'
import { alignDurations } from './durations.mjs'

const require = createRequire(import.meta.url)
export function ffmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG
  if (process.platform==='win32' && process.arch==='x64') {
    try { return require.resolve('@ffmpeg-installer/win32-x64/ffmpeg.exe') } catch {}
  }
  return 'ffmpeg'
}

function argumentsFor(p,spec,first,count,preview,part) {
  const {fps,width,height,lang}=spec
  const args=['-nostdin','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
    '-s',width+'x'+height,'-r',String(fps),'-i','pipe:0']
  if (p.track) args.push('-i',p.track)
  args.push('-map','0:v:0')
  if (p.track) {
    args.push('-map','1:a:0','-af','atrim=start='+(first/fps)+':end='+((first+count)/fps)+
      ',asetpts=PTS-STARTPTS,apad','-ar','48000','-ac','2','-c:a','aac','-b:a','256k')
    const tag=({fr:'fra',en:'eng',de:'deu',it:'ita',es:'spa',pt:'por'})[lang]
    if (typeof tag==='string') args.push('-metadata:s:a:0','language='+tag)
  }
  args.push('-map_metadata','-1','-t',String(count/fps),'-c:v','libx264','-preset',preview?'veryfast':'fast',
    '-flags:v','+bitexact','-crf',preview?'20':'16','-threads','4','-g',String(fps*2),
    '-vf','scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+bitexact,format=yuv420p,setsar=1',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-metadata','title='+(p.film.title || spec.id),'-movflags','+faststart+write_colr',part)
  return args
}

// Workers own one frame in flight each. Only write complete frames in source order.
async function pipeline(p,spec,first,count,limit,args) {
  const slots=[]
  let failure=null, stopped=false, log=''
  const child=spawn(ffmpeg(),args,{windowsHide:true,stdio:['pipe','ignore','pipe']})
  const finished=new Promise(done=>child.once('close',done))
  let stopping=false, killTimer
  // FFmpeg can catch SIGTERM while blocked reading raw frames. Close the input
  // pipe first, then escalate if it still has not exited.
  function stopEncoder() {
    if (stopping) return
    stopping=true
    child.stdin.destroy()
    if (child.exitCode!==null || child.signalCode!==null) return
    child.kill()
    killTimer=setTimeout(()=>{
      if (child.exitCode===null && child.signalCode===null) child.kill('SIGKILL')
    },1000)
    killTimer.unref()
  }
  child.once('close',()=>clearTimeout(killTimer))
  const fail=err=>{
    if (failure || stopped) return
    failure=err
    for (const slot of slots) slot.deliver?.(null)
    stopEncoder()
  }
  child.on('error',fail)
  child.stderr.on('data',data=>{log=(log+data).slice(-4096)})
  child.stdin.on('error',fail)
  child.on('close',code=>{if(code!==0)fail(Error('FFmpeg exited with '+code))})
  function send(slot,index) {
    slot.next=new Promise(resolve=>{slot.deliver=resolve})
    slot.worker.postMessage(first+index)
  }
  try {
    for(let i=0;i<limit;i++){
      const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{file:p.file,spec},execArgv:[]})
      const slot={worker}
      slots.push(slot)
      worker.on('error',fail)
      worker.once('exit',code=>fail(Error('Render worker stopped ('+code+')')))
      worker.on('message',msg=>msg.error?fail(Error('Frame '+msg.frame+': '+msg.error)):slot.deliver(msg))
      send(slot,i)
    }
    for(let i=0;i<count;i++){
      if (failure) throw failure
      const slot=slots[i%limit], img=await slot.next
      if (failure) throw failure
      if (img.frame!==first+i || img.rgba.length!==spec.width*spec.height*4) throw Error('Unexpected raw frame')
      if (i+limit<count) send(slot,i+limit)
      await new Promise((ok,no)=>child.stdin.write(img.rgba,err=>err?no(err):ok()))
    }
    child.stdin.end()
    await finished
    if (failure) throw failure
  } catch (e) {
    throw Error([(failure ?? e).message,log.trim()].filter(Boolean).join('\n'))
  } finally {
    stopped=true
    if (child.exitCode===null && child.signalCode===null) stopEncoder()
    await Promise.all([finished,...slots.map(s=>s.worker.terminate())])
  }
}

export async function render(entry,options={}) {
  const p=await project(entry,options)
  const {first,count}=clip(p,options)
  const spec={...p.spec}, preview=Boolean(options.preview)
  if (preview) {
    // Draw the same composition at reduced resolution, keeping its aspect ratio.
    const ratio=Math.min(1,854/Math.max(spec.width,spec.height))
    for (const key of ['width','height']) spec[key]=Math.max(2,2*Math.round(spec[key]*ratio/2))
  }
  const cap=positive(options.workers ?? process.env.KINMOTION_WORKERS ?? 4,'workers',64)
  const perWorker=192e6+spec.width*spec.height*36
  const limit=Math.max(1,Math.min(cap,availableParallelism(),Math.floor(freemem()/perWorker),count))
  const dir=resolve(options.out ?? 'out')
  mkdirSync(dir,{recursive:true})
  const range=count===p.frames?'':'-f'+first+'-'+(first+count)
  const file=resolve(dir,p.name+range+(preview?'-preview':'')+'.mp4')
  const part=resolve(dir,'.kinmotion-'+randomUUID()+'.mp4')
  try {
    await pipeline(p,spec,first,count,limit,argumentsFor(p,spec,first,count,preview,part))
    if (p.track) alignDurations(part,Math.round(count*1000/spec.fps))
    renameSync(part,file)
    return file
  } finally { rmSync(part,{force:true}) }
}

// Dimensions are whitespace-delimited positive values, not the 0x... codec tag.
export function videoDimensions(video) {
  const [,width,height]=video.match(/(?:^|\s)([1-9]\d{0,4})x([1-9]\d{0,4})(?=\s|,|$)/) ?? []
  return width && height ? [Number(width),Number(height)] : []
}

export function check(file,options={}) {
  const r=spawnSync(ffmpeg(),['-nostdin','-hide_banner','-nostats','-xerror','-i',resolve(file),
    '-map','0:v:0','-map','0:a:0?','-f','null','-'],{windowsHide:true,encoding:'utf8',maxBuffer:8e6})
  if (r.error) throw r.error
  if (r.status!==0) throw Error(r.stderr.slice(-1600))
  const lines=r.stderr.split(/\r?\n/)
  const video=lines.find(x=>x.includes('Video:')) ?? ''
  const audio=lines.find(x=>x.includes('Audio:')) ?? ''
  const frames=Number(r.stderr.match(/frame=\s*(\d+)/)?.[1])
  const fps=Number(video.match(/([\d.]+) fps/)?.[1])
  const [width,height]=videoDimensions(video)
  if (!frames || !fps || !width) throw Error('Unable to verify video properties')
  const report={width,height,frames,fps,duration:frames/fps,
    video:video.split('Video: ')[1], audio:audio.split('Audio: ')[1] ?? null}
  for(const key of ['width','height','fps','duration']) {
    if (options[key]!==undefined && Math.abs(report[key]-positiveNumber(options[key]))>1e-5)
      throw Error('Unexpected '+key+': '+report[key]+' (expected '+options[key]+')')
  }
  return report
}
function positiveNumber(value) {
  if (!(Number(value)>0) || !Number.isFinite(Number(value))) throw Error('Expected a positive value')
  return Number(value)
}
