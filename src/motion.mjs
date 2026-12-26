// Pure time functions. Every value is independent of playback order.
export const clamp = x => Math.max(0, Math.min(1, x))
export const mix = (a, b, u) => a + (b - a) * u
export const at = (t, a=0, b=1) => a === b ? Number(t >= b) : clamp((t - a) / (b - a))
export function ease(t, a=0, b=1) {
  const x = at(t, a, b)
  return x*x*x * (10 + x * (6*x - 15))
}
export const out = (t, a=0, b=1) => 1 - (1 - at(t,a,b))**4
export function pop(t, a=0, b=1, extra=1.35) {
  const x = at(t, a, b) - 1
  return 1 + (1+extra)*x**3 + extra*x*x
}
export function arc(a, b, u, dx=0, dy=0) {
  const h = 4*u*(1-u)
  return [mix(a[0], b[0], u) + h*dx, mix(a[1], b[1], u) + h*dy]
}
export function random(seed=1) {
  let n = seed >>> 0
  return () => { n = (Math.imul(1664525,n)+1013904223) >>> 0; return n/4294967296 }
}
export function iris(ctx, x, y, amount, draw, {width, height, rim=0, color='#fff'}={}) {
  if (amount <= 0) return
  if (amount >= 1) return draw()
  width ??= ctx.canvas.width
  height ??= ctx.canvas.height
  const r = Math.hypot(Math.max(x,width-x), Math.max(y,height-y))*amount
  ctx.save()
  try {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI*2)
    if (rim > 0) {
      ctx.strokeStyle = color
      ctx.lineWidth = 2*rim*Math.sin(Math.PI*amount)
      ctx.stroke()
    }
    ctx.clip()
    draw()
  } finally { ctx.restore() }
}
