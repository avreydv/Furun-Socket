import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import chokidar from 'chokidar'
import config from '../../config.js'
import logger from '../log.js'

const registry = new Map()

const unregister = (file) => {
  for (const [name, entry] of registry) {
    if (entry.file === file) registry.delete(name)
  }
}

const load = async (file) => {
  const abs = path.resolve(file)
  try {
    const mod = await import(`${pathToFileURL(abs).href}?v=${Date.now()}`)
    const plugin = mod.default
    const commands = [].concat(plugin?.command ?? []).filter(Boolean)
    if (!plugin || typeof plugin.run !== 'function' || commands.length === 0) {
      throw new Error(`${path.basename(abs)} must export { command, run }`)
    }
    unregister(abs)
    for (const command of commands) registry.set(String(command).toLowerCase(), { plugin, file: abs })
    return path.basename(abs)
  } catch (err) {
    logger.error(err)
    return null
  }
}

const start = () => {
  const files = fs.readdirSync(config.pluginsDir).filter((file) => file.endsWith('.js'))
  const loaded = files.map((file) => load(path.join(config.pluginsDir, file)))
  return Promise.all(loaded).then((names) => {
    for (const name of names) {
      if (name) logger.notice(`loaded ${name}`)
    }
    const watcher = chokidar.watch(config.pluginsDir, { ignoreInitial: true, depth: 0 })
    let timer
    const reload = (file) => {
      if (!file.endsWith('.js')) return
      clearTimeout(timer)
      timer = setTimeout(async () => {
        if (!fs.existsSync(file)) return
        const name = await load(file)
        if (name) logger.notice(`reloaded ${name}`)
      }, 150)
    }
    watcher.on('add', reload)
    watcher.on('change', reload)
    watcher.on('unlink', (file) => {
      unregister(path.resolve(file))
      logger.notice(`removed ${path.basename(file)}`)
    })
    return watcher
  })
}

export { registry, load, unregister, start }
export default { registry, load, unregister, start }
