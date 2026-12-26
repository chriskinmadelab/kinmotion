// Original, non-musical foley for Signal. Rebuild with node examples/signal/foley.mjs.
import { writeFileSync } from 'node:fs'
import { random } from '../../src/motion.mjs'
const rate=48000, frames=10*rate, channels=[new Float64Array(frames),new Float64Array(frames)]
const noise=random(1234)
const {PI, sin, cos, exp}=Math

function sound(start, length, pan, sample){
  const first=Math.round(start*rate)
  for(let i=0;i<Math.round(rate*length);i++){
    const u=i/(length*rate), pos=first+i
    const a=sample(i/rate,u), angle=(typeof pan==='function'?pan(u):pan)*.25*PI+.25*PI
    if (pos>=0 && pos<frames) {
      channels[0][pos]+=a*cos(angle)
      channels[1][pos]+=a*sin(angle)
    }
  }
}

function air(t,d,level,start,end,cut=0.07){
  let low=0, slow=0
  sound(t,d,u=>start+(end-start)*u,(_,u)=>{
    const g=sin(PI*u)**3
    low+=cut*(.22+g)*(noise()*2-1-low)
    slow+=.016*(low-slow)
    return (low-slow)*g*level*.72
  })
}

function hit(t,level,pan,weight=1) {
  let a=0
  sound(t,.39,pan,(dt,u)=>{
    a+=.36*(noise()*2-1-a)
    const attack=(1-exp(-dt*2200))
    const tap=a*exp(-dt*98)
    const thud=sin(2*PI*(78*dt+1.93*(1-exp(-dt*123)))*weight)*exp(-dt*22)
    return level*attack*(tap+.77*thud)*(1-u)
  })
}

function snap(t,v,p) {
  for (const [delay,amp] of [[0,1],[.019,.62],[.029,.25]]) {
    let a=0,b=0
    sound(t+delay,.09,p,(dt,u)=>{
      a+=.58*(noise()*2-1-a)
      b+=.17*(a-b)
      return v*amp*(a-b)*exp(-dt*206)*(1-u)
    })
  }
}

// A rubber impact, a sweep of paper, three close passes, a collapsing
// tunnel, then the short mechanical sound of the dot finding its seat.
snap(.036,.5,.5)
air(.18,.62,.48,.42,0,.056)
hit(1.13,.77,0,1.4)
air(1.24,.94,1.03,-.63,.65)
snap(1.69,.55,0)
air(1.73,.78,.85,.66,-.48,.026)
hit(2.12,.54,0)
air(2.27,.63,.74,-.87,.74)
air(2.96,1.11,.94,.79,-.67,.04)
air(3.88,.8,.68,-.58,.85,.13)
air(4.44,1.68,1.69,.51,-.42,.032)
for(let i=0;i<5;i++) air(4.66+i*.234,.37,.45,i%2?.55:-.55,0,.145)
air(5.83,.63,.95,-.37,0)
hit(6.33,.95,0,.81)
snap(6.33,.74,0)
air(7.08,.87,.96,-.66,.47)
snap(7.58,.39,-.27)
air(8.02,.46,.39,.33,-.57,.14)
hit(8.4,.51,-.27,1.97)
snap(8.4,.97,-.27)

const out=Buffer.alloc(44+frames*4)
out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8)
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22)
out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32)
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(frames*4,40)
for(let i=0;i<frames;i++) for(let c=0;c<2;c++) {
  out.writeInt16LE(Math.round(24700*Math.tanh(channels[c][i]*1.6)),44+i*4+c*2)
}
writeFileSync(new URL('./signal.wav',import.meta.url),out)
