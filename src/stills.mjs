import { createCanvas } from '@napi-rs/canvas'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { project, drawFrame, marker } from './project.mjs'

const nearest = (p,t) => Math.min(p.frames-1,Math.round(marker(t,p.spec.duration)*p.spec.fps))

export async function frame(entry,options={}) {
  const p = await project(entry,options)
  const i = nearest(p,options.at ?? 0)
  const result = await drawFrame(p.film,p.spec,i)
  const dir = resolve(options.out ?? 'out')
  mkdirSync(dir,{recursive:true})
  const file = resolve(dir,p.name+'-f'+String(i).padStart(6,'0')+'.png')
  writeFileSync(file,result.toBuffer('image/png'))
  return file
}

export async function sheet(entry,options={}) {
  const p = await project(entry,options)
  const {width,height,fps} = p.spec
  const columns = Math.min(p.markers.length, width<height ? 5 : 4)
  const rows = Math.ceil(p.markers.length/columns)
  const scale = Math.min(484/width,458/height)
  const w=Math.round(width*scale), h=Math.round(height*scale), gap=22
  const panel = createCanvas(gap+columns*(w+gap), 88+rows*(h+64))
  const c = panel.getContext('2d')
  c.fillStyle='#141526'
  c.fillRect(0,0,panel.width,panel.height)
  c.fillStyle='#fff'
  c.font='bold 30px sans-serif'
  c.fillText(p.film.title ?? p.spec.id,gap,49,panel.width*.6)
  c.textAlign='right'
  c.fillStyle='#c2c6e8'
  c.font='20px sans-serif'
  c.fillText(p.spec.lang.toUpperCase()+'   /   '+width+' × '+height+'    '+fps+' fps',panel.width-gap,48,panel.width*.32)
  for(const [j,t] of p.markers.entries()){
    const x=gap+(j%columns)*(w+gap), y=82+Math.floor(j/columns)*(h+64)
    const i=nearest(p,t)
    const img=await drawFrame(p.film,p.spec,i)
    c.drawImage(img,x,y,w,h)
    img.width=1
    c.fillStyle='#fff'
    c.textAlign='left'
    c.fillText((i/fps).toFixed(2)+' s',x,y+h+31)
    c.textAlign='right'
    c.fillStyle='#a5a9c8'
    c.fillText('#'+i,x+w,y+h+31)
  }
  const dir=resolve(options.out ?? 'out')
  mkdirSync(dir,{recursive:true})
  const file=resolve(dir,p.name+'-sheet.jpg')
  writeFileSync(file,panel.toBuffer('image/jpeg',95))
  return file
}
