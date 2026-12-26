import { createCanvas } from '@napi-rs/canvas'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'

export function positive(n, key, max) {
  const x = Number(n)
  if (!Number.isSafeInteger(x) || x < 1 || x > max) throw Error(key+' must be an integer in 1..'+max)
  return x
}

export function marker(t, duration) {
  const time = Number(t)
  if (t === '' || !Number.isFinite(time) || time < 0 || time >= duration)
    throw Error('Expected seconds in the range [0, '+duration+'), received '+t)
  return time
}

export async function project(entry, options={}) {
  if (!entry) throw Error('Expected the path to a film module')
  const file = resolve(entry)
  const {default:film} = await import(pathToFileURL(file).href)
  if (typeof film?.draw !== 'function') throw Error('A film must export a default object with a draw function')
  const {id,duration} = film
  const lang = options.lang ?? film.lang ?? 'en'
  for (const value of [id,lang]) {
    if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,62}$/.test(value))
      throw Error('Use a filename-safe id and language code')
  }
  const fps = positive(options.fps ?? film.fps ?? 30, 'fps', 240)
  const width = positive(options.width ?? film.width ?? 1920,'width',8192)
  const height = positive(options.height ?? film.height ?? 1080,'height',8192)
  if (width%2 || height%2 || width*height > 36e6) throw Error('Use even dimensions up to 36 megapixels')
  if (!Number.isFinite(duration) || duration<=0 || duration>86400 || Math.abs(duration*fps-Math.round(duration*fps))>1e-6)
    throw Error('duration must be positive, at most 24 hours, and cover a whole number of frames')
  const spec = {id,lang,duration,fps,width,height}
  const name = [id,lang,width+'x'+height,fps+'fps'].join('-')
  const dir = dirname(file)
  const audio = typeof film.audio === 'object' && film.audio ? film.audio[lang] : film.audio
  if (film.audio && !audio) throw Error('Missing audio for '+lang)
  const track = audio && resolve(dir,audio)
  const times = options.markers ?? film.markers ?? Array.from({length:8},(_,i)=>duration*(i+.5)/8)
  if (!Array.isArray(times) || !times.length || times.length > 60) throw Error('Choose 1 to 60 markers')
  const markers = times.map(t=>marker(t,duration))
  return {film,file,dir,spec,name,track,markers,frames:Math.round(duration*fps)}
}

export async function drawFrame(film, spec, frame) {
  const {width,height,fps} = spec
  if (!Number.isInteger(frame) || frame < 0 || frame >= Math.round(fps*spec.duration)) throw Error('Frame outside the film')
  const surface = createCanvas(width,height)
  const ctx = surface.getContext('2d')
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.fillStyle = film.background ?? '#000'
  ctx.fillRect(0,0,width,height)
  await film.draw({...spec, frame, t:frame/fps, ctx})
  return surface
}

export function clip(p,options) {
  const start = Number(options.from ?? 0), end = Number(options.to ?? p.spec.duration)
  const first = Math.round(start*p.spec.fps), last = Math.round(end*p.spec.fps)
  if (!Number.isFinite(first+last) || start<0 || end>p.spec.duration || last<=first)
    throw Error('The requested interval must be inside the film and at least one frame long')
  if (p.track && !existsSync(p.track)) throw Error('Audio file missing: '+p.track)
  return {first,count:last-first}
}
