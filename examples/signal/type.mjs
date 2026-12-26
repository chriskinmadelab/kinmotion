import { readFileSync } from 'node:fs'
import { GlobalFonts } from '@napi-rs/canvas'
import wawoff2 from 'wawoff2'

const data = readFileSync(new URL('./fonts/files/space-grotesk-latin-700-normal.woff2', import.meta.url))
if (!GlobalFonts.register(Buffer.from(await wawoff2.decompress(data)), 'Kinetic')) {
  throw new Error('Could not load Space Grotesk')
}
