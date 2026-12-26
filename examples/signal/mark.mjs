// The red dot stops one stroke short of the end of the K.
export const paper='#FFF7E7', ink='#151636', red='#FF4B31', blue='#5055FF', sun='#FFD436'

export function mark(c,x,y,size,point=1){
  c.save()
  c.translate(x,y)
  c.scale(size/200,size/200)
  c.fillStyle=ink
  c.beginPath()
  c.roundRect(-94,-94,56,188,28)
  c.fill()
  // The lower arm curls out from behind the rising stroke.
  c.beginPath()
  c.moveTo(-64,17)
  c.lineTo(-19,-20)
  c.lineTo(72,49)
  c.bezierCurveTo(102,74,69,117,38,95)
  c.closePath()
  c.fill()
  c.fillStyle=blue
  c.beginPath()
  c.moveTo(-81,-11)
  c.lineTo(-10,-65)
  c.bezierCurveTo(18,-86,55,-47,24,-20)
  c.lineTo(-74,55)
  c.bezierCurveTo(-96,54,-106,10,-81,-11)
  c.fill()
  c.fillStyle=red
  c.beginPath()
  c.arc(69,-70,27*point,0,Math.PI*2)
  c.fill()
  c.restore()
}
