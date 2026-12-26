# Motion and continuity

## Plan a handoff

Pick a feature the eye can track, such as a wheel hub, a dot over a letter or a thumb on a switch. Mark its position in each shot **after** applying the parent, camera and crop transforms. During the overlap, draw the moving feature once above both shots. Hide its copies in the outgoing and incoming artwork until the transfer is complete.

Match the screen position on the handoff frame and check the speed on either side. An object crossing the cut at speed needs a continuous tangent. A deliberate stop can use a short deceleration and a delayed response from a loose part. Start the new shot's internal action as soon as its first pixels appear.

## Three-second exercise

An indicator detaches from a dark rail, lands at a new position, and becomes the sun in the next shot. Both shots use a single center and radius. The mask grows from the contact and reaches the farthest corner even in a tall frame. This geometry study uses temporary colors.

```js
export default {
  id: 'handoff', title: 'Handoff', width: 1280, height: 720,
  fps: 30, duration: 3, markers: [0.25, 0.8, 1.2, 1.5, 2.4],
  draw({ ctx: c, t, width: w, height: h }) {
    function phase(a, b) {
      const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
      return u * u * (3 - 2 * u)
    }
    const travel = phase(0.35, 1.2)
    const reveal = phase(1.2, 2.1)
    const x = w * (0.18 + 0.5 * travel)
    const y = h * (0.6 - 0.3 * travel - 0.15 * Math.sin(Math.PI * travel))
    const r = Math.min(w, h) * (0.04 + 0.075 * reveal)
    const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
    function circle(radius) {
      c.beginPath()
      c.arc(x, y, radius, 0, Math.PI * 2)
    }
    c.fillStyle = '#172138'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#62718f'
    c.fillRect(0, h * 0.595, w * 0.18, h * 0.01)
    c.save()
    circle(r + reach * reveal)
    c.clip()
    c.fillStyle = '#fde3c0'
    c.fillRect(0, 0, w, h)
    const horizon = h * (0.69 - 0.1 * phase(1.2, 2.5))
    c.fillStyle = '#247784'
    c.fillRect(0, horizon, w, h - horizon)
    c.restore()
    circle(r)
    c.fillStyle = '#fd7548'
    c.fill()
  }
}
```

Inspect frames 35, 36 and 37 at 30 fps. At 1.2 s the dot stops on the destination. The source rail stays behind, the sky spreads beneath the dot and the horizon finishes moving after the reveal. Resample the same frames in reverse order to expose hidden state. Try a square canvas and check the corners at 2.1 s.

## Diagnose visible defects

| What the viewer sees | Where to look | What to change |
| --- | --- | --- |
| A prop swims inside a hand | Compare the distance between a knuckle and a fixed point on the prop through the full turn. | Give the prop and gripping fingers one wrist transform. Draw the far fingers, prop, then visible fingers in depth order. At a handoff, transfer the grip at the exact contact. |
| A wrist detaches or the hand changes shape in one frame | Check silhouette crops on the approach, contact and recovery. | Pivot the forearm at the elbow. Overlap the cuff and wrist. Uncurl the index gradually, keeping a plausible thumb side as the grip turns. |
| An extra mark blinks on a profile | Inspect the far eye and brow at several head angles. | Hide them when occluded by the nose bridge. Clip the iris and highlights to the opening between the lids. Aim the gaze at the object as it moves. |
| A planted foot slides | Overlay successive frames with camera movement removed. | Lock the contact point in world space during stance and solve the leg back to the moving hip. |
| A button reacts before contact | Mark the first frame where the fingertip reaches the surface. | Share one time between contact, maximum compression and the intended sound attack. Allow a slower release. |
| A camera move loses the subject | Compare the tracked feature before and after projection. | Anchor the camera to the feature, then stage foreground, middle distance and background at distinct depths. Use actual geometry for turns that expose a hidden surface. |

For repeating gestures, inspect an entire cycle and the seam into the next action. Review at normal speed after stepping through frames. A mathematically smooth path can still feel weightless.
