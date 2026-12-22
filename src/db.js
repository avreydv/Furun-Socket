import fs from 'node:fs'
import path from 'node:path'
import config from '../config.js'

const cache = new Map()
const timers = new Map()

const keyOf = (kind, jid) => `${kind}:${jid}`
const dirOf = (kind) => path.join(config.dataDir, kind)
const fileOf = (kind, jid) => path.join(dirOf(kind), `${jid.replace(/[^a-zA-Z0-9]/g, '_')}.json`)

const read = (kind, jid) => {
  const key = keyOf(kind, jid)
  if (cache.has(key)) return cache.get(key)
  let data
  try {
    data = JSON.parse(fs.readFileSync(fileOf(kind, jid), 'utf8'))
  } catch {
    data = { id: jid, createdAt: Date.now() }
  }
  cache.set(key, data)
  return data
}

const write = (kind, jid, data) => {
  const file = fileOf(kind, jid)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, file)
}

const schedule = (kind, jid) => {
  const key = keyOf(kind, jid)
  clearTimeout(timers.get(key))
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key)
      write(kind, jid, cache.get(key))
    }, 200)
  )
}

const db = {
  get: (kind, jid) => read(kind, jid),
  patch(kind, jid, fn) {
    const data = read(kind, jid)
    fn(data)
    data.updatedAt = Date.now()
    schedule(kind, jid)
    return data
  },
  flush() {
    for (const [key, timer] of timers) {
      clearTimeout(timer)
      const index = key.indexOf(':')
      write(key.slice(0, index), key.slice(index + 1), cache.get(key))
    }
    timers.clear()
  }
}

export default db
