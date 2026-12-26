import './type.mjs'
import {ease,out,pop,at,mix,arc} from '../../src/motion.mjs'
import {mark,paper,ink,red,blue,sun} from './mark.mjs'

const {cos,sin,PI,min,max,hypot}=Math
const tau=2*PI
function place(c,x,y,k,r,draw) {
  if(k<=0)return
  c.save()
  c.translate(x,y)
  c.rotate(r)
  c.scale(k,k)
  draw()
  c.restore()
}
function dot(c,x,y,r,color) {
  if(r<=0)return
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fillStyle=color
  c.fill()
}
function line(c,color,w) {
  c.strokeStyle=color
  c.lineWidth=w
  c.stroke()
}
function star(c,x,y,r,angle,color) {
  place(c,x,y,r/30,angle,()=>{
    c.beginPath()
    c.moveTo(-30,0)
    for(let i=0;i<4;i++){
      c.quadraticCurveTo(0,0,0,-30)
      c.rotate(PI/2)
    }
    c.fillStyle=color
    c.fill()
  })
}
function burst(c,x,y,r,t,color) {
  if(t<=0||t>=1)return
  const u=out(t,0,1)
  place(c,x,y,r,0,()=>{
    c.lineCap='round'
    for(let i=0;i<9;i++){
      const a=i*tau/9+.14, k=.8+.24*sin(i*1.6)
      const p=k*(.18+.82*t),q=k*(.18+.82*u)
      c.beginPath()
      c.moveTo(p*cos(a),p*sin(a))
      c.lineTo(q*cos(a),q*sin(a))
      line(c,color,.034*(1-t*t))
    }
  })
}

// Letter-by-letter placement lets the first words react to the bouncing period.
function glyphs(c,str,size,spacing=-.066){
  c.font=size+'px Kinetic'
  let w=0
  const letters=[...str].map(ch=>{
    const advance=c.measureText(ch).width
    const x=w+advance*.5
    w+=advance+size*spacing
    return {ch,x}
  })
  return {letters,w:w-spacing*size}
}
function type(c,str,size,x,y,spacing,color,pose){
  const {letters,w}=glyphs(c,str,size,spacing)
  c.textAlign='center'
  c.textBaseline='alphabetic'
  c.fillStyle=color
  letters.forEach(({ch,x:offset},i)=>{
    const [dx,dy,k,r]=pose(i,offset)
    place(c,x+offset-w*.5+dx,y+dy,k,r,()=>c.fillText(ch,0,0))
  })
}
function edge(c,x,y,side,scale,phase) {
  // Four tangential tracks make a corner of the poster.
  place(c,x,y,scale,side,()=>{
    for(let i=0;i<4;i++) {
      const r=152+43*i
      c.beginPath()
      c.moveTo(98-r,-500)
      c.lineTo(98-r,-136)
      c.arc(98,-136,r,PI,PI/2,true)
      c.lineTo(600,-136+r)
      line(c,[ink,blue,red,sun][i],43.5)
    }
    star(c,-253,120,31,phase,blue)
    star(c,-212,150,15,phase*.63,red)
  })
}
function opening(c,w,h,t){
  const stack=w/h<1.20
  const size=stack?min(w*.436,h*.405):min(w*.229,h*.398)
  const jump=at(t,.23,1.13), spread=ease(t,1.08,1.64)
  const radius=size*.094
  const row=stack?'dot':'One dot'
  const block=glyphs(c,row,size)
  const xStart=block.w*.5-radius*.17
  const baseline=stack?size*.617:size*.225
  const ground=stack?min(h*.345,baseline+208):h*.236
  const sag=115*(ease(t,1.06,1.27)-ease(t,1.27,1.57))
  const rise=ease(t,1.28,1.98)
  const [bx,by]=t<=1.13
    ?arc([xStart,baseline-radius],[0,ground-radius],jump,stack?217:39,-min(.34*h,423))
    :[0,mix(ground-radius,-min(h*.28,w*.29),rise)]
  const leave=ease(t,.38,1.41)
  const scale=stack?1.06:1.55
  edge(c,w*.5+295*leave,-h*.5-311*leave,0,scale,t)
  edge(c,-w*.5-295*leave,h*.5+311*leave,PI,scale,t)
  function word(label,x,y){
    type(c,label,size,x,y,-.066,ink,i=>{
      const u=ease(t,.53+i*.019,1.12+i*.019)
      return [-u*w*.84,-u*(h*.12+y*.2)+8*sin(6*t-.2*i),1-.29*u,-.22*u]
    })
  }
  if(stack)word('One',0,baseline-size*.81)
  word(row,-radius*1.19,baseline)
  const base=ground+sag
  // A taut line bends under the ball. Four offset waves separate as it springs back.
  c.lineCap='round'
  const fan=ease(t,1.35,2.1)
  const ribbon=4+fan*86
  for(let i=0;i<4;i++){
    const track=3-i
    const amplitude=(36+65*fan)*spread
    c.beginPath()
    for(let k=0;k<=90;k++){
      const x=w*(k/90-.5)*1.12
      const peak=Math.exp(-(x*x)/(210*210+rise*340000))
      const y=ground+sag*peak+track*(ribbon-.28)*spread-78*fan
        -rise*peak*(ground+min(h*.28,w*.29))
        +amplitude*sin(2.7*PI*x/w+rise*3.1)*(1-peak)
      if(k===0)c.moveTo(x,y)
      else c.lineTo(x,y)
    }
    line(c,[red,sun,blue,ink][i],ribbon)
  }
  const yy=by+sag-ribbon*.46-78*fan-radius*rise
  const squash=sin(PI*at(t,1.06,1.34))
  const r=radius*(1+.29*sin(PI*jump))*(1+.25*rise)
  place(c,bx,yy+r*.29*squash,r,0,()=>{
    c.scale(1+.36*squash,1-.29*squash)
    dot(c,0,0,1,red)
  })
  burst(c,bx,yy,154,.16+at(t,0,.42),red)
  burst(c,0,base-radius,252,at(t,1.13,1.72),ink)
  burst(c,0,yy,215,at(t,1.68,2.36),blue)
}

function ellipse(c,a,b,theta){
  c.beginPath()
  c.ellipse(0,0,a,b,theta,0,tau)
  line(c,'#494768',1.8)
}
// Each satellite has its own plane. Draw the far and near arcs separately.
function orbit(c,w,h,t) {
  const intro=out(t,2.01,2.88)
  const leave=ease(t,4.23,5.08)
  const v=(t-2.1)*2.12+leave*3.27
  const a=min(w*.404,h*.65)*(1-.9*leave)
  const b=min(h*.31,w*.31)*(1-.77*leave)
  const tilt=.19*sin(v*.87)-.24-1.6*leave
  const reach=min(w*.49,h*.51)
  const wide=w/h>1.3
  const stars=[[.39,.31],[.40,-.265],[-.345,-.31],[-.39,.21],[.16,-.394],[-.13,.37]]
  stars.forEach(([x,y],i)=>{
    star(c,x*w,y*h,(i%3===0?36:20)*(1+.37*sin(5*t+i)),t*.9+i,[sun,paper,blue][i%3])
  })
  const tracks=[
    [red,-PI/2,1,1,tilt],
    [sun,PI*.49,.81,1.07,-tilt+.30],
    [blue,-PI*.28,1.02,1.08,tilt+.61]
  ]
  const layer=(front)=>{
    for(const [color,phase,stretch,speed,angle] of tracks){
      const aa=a*stretch,bb=b*(2-stretch)
      const theta=phase+v*speed
      if(!front)ellipse(c,aa,bb,angle)
      place(c,0,0,1,angle,()=>{
        for(let i=130;i>=0;i--){
          const age=i/130, q=theta-age*(1.12+1.26*leave)
          if((sin(q)>=0)!==front)continue
          const k=(.76+.25*sin(q))*(1-.82*age)
          const size=reach*(i===0?.139:.088)*k
          dot(c,aa*cos(q),bb*sin(q),size,color)
        }
      })
    }
  }
  layer(false)
  const font=wide?min(w*.292,h*.448):w*.323
  place(c,0,0,intro*(1-leave),-.095+.14*leave,()=>{
    c.transform(1,0,-.10,1,0,0)
    type(c,'Move',font,0,font*.30,-.089,paper,i=>{
      const step=out(t,2.14+.073*i,2.97+.073*i)
      return [0,(1-step)*.36*font,step,-.047*(1-step)]
    })
  })
  layer(true)
}

function tunnel(c,w,h,t) {
  const full=hypot(w,h)*.54
  const colors=[blue,paper,sun,red,ink,blue,paper]
  colors.forEach((color,i)=>{
    const u=at(t,4.64+i*.122,5.64+i*.122)
    if(u<=0)return
    const r=full*(u*u*(2-u))
    const a=3.1*t+i*.58
    const dev=min(w,h)*.165*sin(PI*u)
    dot(c,dev*cos(a),dev*sin(a),r,color)
  })
}
function lockup(c,w,h,t){
  const land=pop(t,6.11,6.61,.91)
  const extend=ease(t,7.10,7.94)
  const stacked=w/h<1.21
  const font=stacked?w*.164:min(w*.141,h*.26)
  const lineWidth=glyphs(c,'Kinmotion',font,-.069).w
  const icon=stacked?font*1.78:font*.842
  const start=min(w,h)*.458
  const endX=stacked?0:-(lineWidth+font*.219)*.5
  const endY=stacked?-font*1.43:-font*.17
  const size=mix(start,icon,extend)*land
  const x=endX*extend,y=endY*extend
  const wordX=stacked?0:x+size*.5+font*.219+lineWidth*.5
  const wordY=stacked?font*.48:font*.18
  if(extend>0){
    c.save()
    c.beginPath()
    if(stacked)c.rect(-w/2,y+size*.5,w,h)
    else c.rect(x+size*.5,-h/2,w,h)
    c.clip()
    type(c,'Kinmotion',font,wordX,wordY,-.069,ink,i=>{
      const u=out(t,7.19+.04*i,7.84+.04*i)
      return [0,(1-u)*font*.98,u,.139*(1-u)]
    })
    c.restore()
  }
  const caption='Motion design for agents'
  const inkIn=out(t,8.05,8.76)
  if(inkIn>0){
    const size=font*(stacked?.335:.265)
    const by=wordY+font*.58
    c.save()
    c.beginPath()
    c.rect(-w/2,by-size*1.1,w,size*1.39)
    c.clip()
    type(c,caption,size,0,by,-.025,ink,()=>[0,(1-inkIn)*1.5*size,1,0])
    c.restore()
  }
  burst(c,0,0,start*.92,at(t,6.33,7.15),blue)
  if(size>0){
    place(c,x,y,size/200,-.23*(1-land),()=>mark(c,0,0,200,0))
    const jump=at(t,7.12,8.4)
    const fly=sin(PI*jump)
    const r=(size*.135+14*fly)*(1-.17*sin(PI*at(t,8.32,8.51)))
    const px=x+.345*size+min(w*.25,h*.43)*fly
    const py=y-.35*size-min(h*.223,254)*fly
    dot(c,px,py,r,red)
    burst(c,px,py,r*3.9,at(t,8.40,8.91),red)
  }
}

export default {
  id:'signal', audio:'signal.wav',
  sources:['type.mjs','mark.mjs','foley.mjs','fonts/LICENSE','fonts/files/space-grotesk-latin-700-normal.woff2'],
  title:'Kinmotion',width:1920,height:1080,fps:30,duration:10,
  markers:[.12,1.83,3.14,3.55,4.23,5.32,5.68,6.79,7.84,9.3],
  draw({ctx:c,t,width,height}){
    c.save()
    const unit=min(width,height)/1080
    const w=width/unit,h=height/unit
    c.translate(width/2,height/2)
    c.scale(unit,unit)
    c.fillStyle=t<2.32?paper:ink
    c.fillRect(-w/2,-h/2,w,h)
    if(t<2.32)opening(c,w,h,t)
    if(t>1.86&&t<5.64){
      c.save()
      if(t<2.32){
        const k=ease(t,1.86,2.32)
        dot(c,0,-min(h*.28,w*.29)*(1-k),.57*hypot(w,h)*k,ink)
        c.clip()
      }
      orbit(c,w,h,t)
      c.restore()
    }
    if(t>4.64)tunnel(c,w,h,t)
    if(t>6.11)lockup(c,w,h,t)
    c.restore()
  }
}
