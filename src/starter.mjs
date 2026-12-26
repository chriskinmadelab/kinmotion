// One gesture, one point of impact, three hands-off layouts.
// Keep your own colours, copy, drawings and sounds in this folder.
export default {
  id: 'pulse', title: 'Pulse', width: 1920, height: 1080,
  fps: 30, duration: 3, markers: [0.2,0.65,0.95,1.08,1.24,1.48,1.85,2.4],
  draw({ctx: c, t, width: w, height: h}) {
    const s = Math.min(w,h)
    const p = Math.min(1,t)
    const u = Math.max(0,Math.min(1,(t-1)/1.15))
    const y = h*.20+s*.40*p*p
    const radius = s*.066
    c.fillStyle = '#142d36'
    c.fillRect(0,0,w,h)
    c.fillStyle = '#f9f2d5'
    c.fillRect(w*.20,h*.20+s*.466,w*.60,s*.006)
    c.beginPath()
    c.arc(w/2,y,radius+u*u*Math.hypot(w,h),0,Math.PI*2)
    c.fillStyle = '#ff7142'
    c.fill()
    if (u>0) {
      c.beginPath()
      c.arc(w/2,y,s*.06+u*u*s*.3,0,Math.PI*2)
      c.lineWidth = s*.014
      c.strokeStyle = '#142d36'
      c.stroke()
    }
  }
}
