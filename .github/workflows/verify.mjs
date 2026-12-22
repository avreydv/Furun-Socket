import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..', '..')
const skip = new Set(['node_modules', 'auth', 'data', '.git'])
const files = []

const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(abs)
    else if (entry.name.endsWith('.js') && entry.name !== 'index.js') files.push(abs)
  }
}

walk(root)

for (const file of files) {
  await import(pathToFileURL(file).href)
}

console.log(`Imported ${files.length} modules successfully`)
