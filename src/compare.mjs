import { mkdir, readFile, lstat, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path'

const signature = '<!doctype html>\n<!-- Kinmotion comparison -->'

/** A portable, offline viewer. The original media stays beside the project. */
export async function compare({ before, after, outDir, fps = 30, markers = [] }) {
  if (!outDir) throw Error('Provide a comparison folder with --out.')
  const out = resolve(outDir)
  const index = join(out, 'index.html')
  const rate = Number(fps)
  if (!Number.isFinite(rate) || rate <= 0) throw Error('FPS must be positive.')
  if (!Array.isArray(markers) || markers.some(t => !Number.isFinite(t) || t < 0)) {
    throw Error('Markers must be nonnegative times in seconds.')
  }
  const files = []
  for (const movie of [before, after]) {
    if (!movie || !(await lstat(movie).catch(() => null))?.isFile()) throw Error(`Missing local movie: ${movie}`)
    const path = relative(out, resolve(movie))
    if (isAbsolute(path)) throw Error('Keep the comparison and both movies on the same volume.')
    files.push({ name: basename(movie), src: path.split(sep).map(encodeURIComponent).join('/') })
  }
  const data = JSON.stringify({ files, fps: rate, markers }).replaceAll('<', '\\u003c')
  await mkdir(out, { recursive: true })
  const existing = await lstat(index).catch(err => { if (err.code !== 'ENOENT') throw err })
  if (existing && (!existing.isFile() || !(await readFile(index, 'utf8')).startsWith(signature))) {
    throw Error('Choose a comparison directory without an unrelated index.html.')
  }
  const html = `${signature}
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Compare cuts · Kinmotion</title>
<style>
:root{--ink:#151636;--blue:#5055ff;--paper:#fff7e7;--red:#ff4b31;--line:#dfdacf;--muted:#575970}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.3 system-ui,sans-serif}
main{width:min(94%,1760px);margin:auto}
header,section,footer,.row,h1,figcaption{display:flex;align-items:center;gap:12px}
header,section,footer{justify-content:space-between;flex-wrap:wrap}
header{padding:clamp(12px,3vh,36px) 0}
h1{font-size:clamp(22px,2vw,32px);letter-spacing:-.05em;margin:0}
h1 svg{width:1.55em;height:1.55em}h1 span{letter-spacing:-.02em;font-weight:450;font-size:.73em;padding-left:14px;border-left:1px solid var(--line)}
button,select,input{font:inherit;color:inherit}
button,select{background:white;border:1px solid var(--line);border-radius:8px;cursor:pointer;min-height:40px;padding:0 12px;font-size:14px;font-weight:600}
button:hover,select:hover{border-color:var(--blue)}
button[aria-pressed=true],#play{background:var(--ink);color:white;border-color:var(--ink)}
#play{min-width:76px;background:var(--blue);border-color:var(--blue)}
:focus-visible{outline:3px solid var(--red);outline-offset:3px}
.row{gap:6px;flex-wrap:wrap}
#stage{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
figure{margin:0;min-width:0}figcaption{font-size:14px;font-weight:650;margin-bottom:8px}
figcaption b{display:grid;place-items:center;min-width:26px;height:26px;border-radius:6px;background:var(--ink);color:white}
figure+figure b{background:var(--blue)}
figcaption span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-weight:400}
video{display:block;width:100%;height:min(62dvh,calc(26.4vw + 1px));min-height:120px;object-fit:contain;background:#0c0d1d;border-radius:12px;cursor:pointer}
#stage:not([data-view=c]){grid-template-columns:100%}
#stage:not([data-view=c]) figure{grid-area:1/1}
#stage:not([data-view=c]) video{height:min(62dvh,53vw)}
#stage[data-view=a] figure+figure,#stage[data-view=b] figure:first-child{visibility:hidden}
.player{background:white;padding:12px 16px 16px;margin-top:16px;border:1px solid var(--line);border-radius:14px}
#seek{width:100%;margin:0;height:26px;cursor:pointer;accent-color:var(--blue)}
time,.jump{font:600 14px/1.4 ui-monospace,monospace;font-variant-numeric:tabular-nums}
.jump{display:flex;align-items:center;gap:4px;padding:0 6px}
.jump input{background:#f6f5f0;padding:6px;width:8ch;border:0;border-bottom:1px solid var(--line);text-align:right}
footer{font-size:13px;color:var(--muted);margin:14px 0 24px}
#error{color:#8e1526;overflow-wrap:anywhere}
@media(max-width:820px){header,section{justify-content:center}.row{justify-content:center}footer{justify-content:center;text-align:center}}
@media(max-width:600px){#stage{grid-template-columns:100%;gap:8px}video{height:min(29dvh,53vw)}figcaption{font-size:13px;margin-bottom:4px}
.player{padding:6px 6px 10px;margin-top:10px}button,select{padding:0 8px}header{gap:8px}.jump{padding:0}time{font-size:12px}}
</style></head>
<body><main>
<header>
  <h1><svg aria-hidden="true" viewBox="-100 -100 200 200">
    <rect x="-94" y="-94" width="56" height="188" rx="28" fill="#151636"/>
    <path d="M-64 17 -19 -20 72 49C102 74 69 117 38 95Z" fill="#151636"/>
    <path d="M-81 -11 -10 -65C18 -86 55 -47 24 -20L-74 55C-96 54 -106 10 -81 -11Z" fill="#5055ff"/>
    <circle cx="69" cy="-70" r="27" fill="#ff4b31"/>
  </svg>Kinmotion <span>Compare cuts</span></h1>
  <div class="row" role="group" aria-label="View">
    <button data-view="a">A · Before</button><button data-view="b">B · After</button><button data-view="c">C · Side by side</button>
  </div>
</header>
<p id="error" role="alert" hidden></p>
<div id="stage" data-view="c">
  <figure><figcaption><b>A</b> Before <span></span></figcaption><video playsinline muted preload="auto"></video></figure>
  <figure><figcaption><b>B</b> After <span></span></figcaption><video playsinline preload="auto"></video></figure>
</div>
<div class="player">
  <input id="seek" type="range" min="0" max="0" value="0" step="1" aria-label="Seek by frame">
  <section>
    <div class="row">
      <button id="play">Play</button>
      <button id="prev" aria-label="Previous frame">−1</button><button id="next" aria-label="Next frame">+1</button>
      <form class="jump"><input id="jump" inputmode="decimal" aria-label="Jump to time in seconds" title="Enter seconds and press Return" value="0.000">s</form>
      <time id="frame" aria-label="Frame">0</time>
    </div>
    <div class="row">
      <select id="segment" aria-label="Loop region"></select><button id="loop" aria-pressed="false">Loop</button>
      <select id="speed" aria-label="Speed"><option value=".25">¼×</option><option value=".5">½×</option><option selected value="1">1×</option><option value="1.5">1.5×</option></select>
      <select id="audio" aria-label="Soundtrack"><option value="1">Audio B</option><option value="0">Audio A</option><option value="-1">Mute</option></select>
    </div>
  </section>
</div>
<footer><span>A / B / C &nbsp; View &nbsp;·&nbsp; Space &nbsp; Play or pause &nbsp;·&nbsp; ← → &nbsp; Step &nbsp;·&nbsp; L &nbsp; Loop</span>
<span id="meta">Loading both cuts…</span></footer>
</main><script>(${player.toString()})(${data})</script></body></html>`
  await writeFile(index, html, { flag: existing ? 'w' : 'wx' })
  return index
}

// Serialized into the page for local use without a server or external scripts.
function player({ files, fps, markers }) {
  const $ = sel => document.querySelector(sel)
  const media = [...document.querySelectorAll('video')]
  const [a, b] = media
  const seek = $('#seek'), jump = $('#jump'), segment = $('#segment')
  const modes = document.querySelectorAll('button[data-view]')
  let end = 0, current = 0, running = false, loop = false, regions = [], raf, resume = false
  const region = () => regions[segment.selectedIndex] || [0, end]
  const rate = () => Number($('#speed').value)
  function view(name) {
    $('#stage').dataset.view = name
    modes.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === name))
  }
  function display(frame) {
    current = Math.max(0, Math.min(end - 1, frame))
    seek.value = current
    $('#frame').textContent = 'f ' + current + ' / ' + (end - 1)
    if (document.activeElement !== jump) jump.value = (current / fps).toFixed(3)
    if (current < region()[0] || current >= region()[1]) segment.selectedIndex = 0
  }
  function go(frame) {
    if (!end) return
    display(frame)
    // Sample just inside the frame to avoid rounding to its predecessor.
    for (const v of media) {
      v.playbackRate = rate()
      v.currentTime = current ? (current + 0.05) / fps : 0
    }
  }
  function pause(snap = true) {
    running = false
    cancelAnimationFrame(raf)
    media.forEach(v => v.pause())
    if (snap) go(current)
    $('#play').textContent = 'Play'
  }
  function fail(message) {
    pause(false)
    $('#error').hidden = false
    $('#error').textContent = message
  }
  function tick() {
    if (!running) return
    const n = Math.floor(b.currentTime * fps + 1e-5)
    if (loop && n >= region()[1]) go(region()[0])
    else if (n >= end) return finish()
    else if (current !== n) display(n)
    if (!a.seeking && !b.seeking) {
      const drift = b.currentTime - a.currentTime
      if (Math.abs(drift) > 1 / fps) a.currentTime = b.currentTime
      else {
        const target = rate() * (Math.abs(drift) > .006 ? 1 + .03 * Math.sign(drift) : 1)
        if (Math.abs(a.playbackRate - target) > .001) a.playbackRate = target
      }
    }
    raf = requestAnimationFrame(tick)
  }
  async function play() {
    if (!end || running) return
    if (current === end - 1) go(loop ? region()[0] : 0)
    running = true
    $('#play').textContent = 'Pause'
    raf = requestAnimationFrame(tick)
    try { await Promise.all(media.map(v => v.play())) }
    catch (error) { if (running && error.name !== 'AbortError') fail(error.message) }
  }
  function finish() {
    if (!running) return
    pause(false)
    go(loop ? region()[0] : end - 1)
    if (loop) play()
  }
  function init() {
    if (end || !media.every(v => Number.isFinite(v.duration) && v.duration > 0)) return
    end = Math.max(1, Math.round(Math.min(a.duration, b.duration) * fps))
    seek.max = end - 1
    $('#meta').textContent = fps + ' fps · Shared duration ' + (end / fps).toFixed(3) + ' s'
    const cuts = [...new Set([0, ...markers.map(t => Math.round(t * fps)).filter(n => n < end), end])].sort((a,b) => a-b)
    regions = [[0,end]]
    segment.add(new Option('Whole cut', '0'))
    if (cuts.length > 2) {
      for (let i = 1; i < cuts.length; ++i) {
        const from = cuts[i-1], to = cuts[i]
        regions.push([from, to])
        segment.add(new Option((from / fps).toFixed(2) + ' – ' + (to / fps).toFixed(2) + ' s', String(i)))
      }
    }
    segment.hidden = regions.length === 1
    go(0)
  }
  const toggle = () => running ? pause() : play()
  const step = delta => { pause(false); go(current + delta) }
  $('#play').onclick = toggle
  $('#prev').onclick = () => step(-1)
  $('#next').onclick = () => step(1)
  $('#audio').onchange = e => media.forEach((v,i) => { v.muted = i !== Number(e.target.value) })
  $('#speed').onchange = () => media.forEach(v => { v.playbackRate = rate() })
  $('#loop').onclick = () => { loop = !loop; $('#loop').setAttribute('aria-pressed', loop) }
  segment.onchange = () => go(region()[0])
  seek.oninput = () => { if (running) { resume = true; pause(false) } go(Number(seek.value)) }
  seek.onchange = () => { if (resume) { resume = false; play() } }
  jump.onfocus = () => { pause(); jump.select() }
  jump.form.onsubmit = e => {
    e.preventDefault()
    const t = Number(jump.value.replace(',', '.'))
    jump.blur()
    go(Number.isFinite(t) ? Math.round(t * fps) : current)
  }
  jump.onblur = () => { jump.value = (current / fps).toFixed(3) }
  modes.forEach(btn => { btn.onclick = () => view(btn.dataset.view) })
  view('c')
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target === jump || e.target.tagName === 'SELECT') return
    const k = e.key.toLowerCase()
    if (e.repeat && !k.startsWith('arrow')) return
    if (['a','b','c'].includes(k)) view(k)
    else if (k === ' ') toggle()
    else if (k === 'arrowleft' || k === 'arrowright') step(k === 'arrowleft' ? -1 : 1)
    else if (k === 'l') $('#loop').click()
    else return
    e.preventDefault()
  })
  document.onvisibilitychange = () => { if (document.hidden && running) pause() }
  media.forEach((v, i) => {
    v.closest('figure').querySelector('span').textContent = files[i].name
    v.onloadedmetadata = init
    v.onended = () => { if (v.ended) finish() }
    v.onerror = () => fail('Cannot open ' + files[i].name + '. Check its location and codec, then reload.')
    v.onclick = toggle
    v.src = files[i].src
  })
}
