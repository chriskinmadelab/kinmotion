#!/usr/bin/env node
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { cli } from './engine.mjs'

if (!existsSync(cli)) {
  console.error('Kinmotion engine missing. Run the setup.mjs beside this launcher first.')
  process.exitCode = 1
} else {
  await import(pathToFileURL(cli).href)
}
