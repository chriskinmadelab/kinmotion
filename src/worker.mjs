import { parentPort, workerData } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'
import { drawFrame } from './project.mjs'

const {file,spec} = workerData
const {default:film} = await import(pathToFileURL(file).href)
parentPort.on('message', async frame => {
  try {
    const canvas = await drawFrame(film,spec,frame)
    const rgba = Uint8Array.from(canvas.data())
    canvas.width=1
    parentPort.postMessage({frame,rgba},[rgba.buffer])
  } catch (e) {
    parentPort.postMessage({frame,error:e.stack || String(e)})
  }
})
