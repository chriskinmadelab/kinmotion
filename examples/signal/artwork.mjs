// Build the repository cover and the contact strip from the same film elements.
import './type.mjs'
import {createCanvas} from '@napi-rs/canvas'
import {writeFileSync,mkdirSync} from 'node:fs'
import {mark,paper,ink,red,blue,sun} from './mark.mjs'
import {drawFrame} from '../../src/project.mjs'
import film from './film.mjs'

const dir=new URL('../../media/',import.meta.url)
mkdirSync(dir,{recursive:true})
const save=(canvas,file)=>writeFileSync(new URL(file,dir),canvas.toBuffer('image/png'))
const cover=createCanvas(1600,900),c=cover.getContext('2d')
c.fillStyle=paper
c.fillRect(0,0,1600,900)
const tau=2*Math.PI
function type(text,x,y,size,color=ink,align='center'){
  c.font=size+'px Kinetic'
  c.textAlign=align
  c.fillStyle=color
  c.fillText(text,x,y)
}
function star(x,y,r,col){
  c.save()
  c.translate(x,y)
  c.beginPath()
  c.moveTo(-r,0)
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,0,-r);c.rotate(tau/4)}
  c.fillStyle=col
  c.fill()
  c.restore()
}
function ribbon(x,y,flip){
  c.save()
  c.translate(x,y)
  if (flip) c.rotate(Math.PI)
  c.rotate(-.43)
  for(const [i,col] of [red,sun,blue,ink].entries()){
    c.beginPath()
    c.ellipse(0,0,438+46*i,210+46*i,0,0,tau)
    c.lineWidth=47
    c.strokeStyle=col
    c.stroke()
  }
  c.restore()
}
ribbon(113,-155,0)
ribbon(1487,1055,1)
star(1394,219,47,blue)
star(1451,174,16,red)
star(248,687,42,sun)
star(297,720,17,red)
mark(c,302,412,185)
type('Kinmotion',435,480,197,ink,'left')
type('Motion design for agents',823,600,56)
save(cover,'kinmotion.png')
const badge=createCanvas(512,512),bc=badge.getContext('2d')
bc.fillStyle=paper;bc.fillRect(0,0,512,512);mark(bc,256,256,350)
save(badge,'mark.png')
const cards=createCanvas(1840,840),p=cards.getContext('2d')
p.fillStyle='#2B2C51';p.fillRect(0,0,1840,840)
p.fillStyle=paper;p.font='46px Kinetic';p.fillText('Signal    /    One scene, three compositions',56,81)
for (const [w,h,x,y,at] of [[896,504,54,199,101],[432,432,986,235,3],[324,576,1454,163,278]]) {
  const img=await drawFrame(film,{width:w,height:h,fps:30,duration:10,lang:'en'},at)
  p.save()
  p.shadowColor='#08081977';p.shadowOffsetY=16;p.shadowBlur=36
  p.fillStyle=paper;p.fillRect(x-4,y-4,w+8,h+8);p.restore()
  p.drawImage(img,x,y)
}
save(cards,'formats.png')
