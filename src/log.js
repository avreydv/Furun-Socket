import config from '../config.js'

const colors = {
  debug: 90,
  info: 36,
  notice: 35,
  send: 32,
  warn: 33,
  error: 31
}

const weights = {
  debug: 10,
  info: 20,
  notice: 20,
  send: 20,
  warn: 30,
  error: 40,
  silent: 99
}

let current = weights[config.logLevel] ? config.logLevel : 'info'
let threshold = weights[current]

const stamp = () => {
  const d = new Date()
  const p = (n, width = 2) => String(n).padStart(width, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
}

const stringify = (value) => {
  if (value instanceof Error) return value.stack ?? value.message
  if (typeof value === 'object' && value !== null) {
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

const write = (level, args) => {
  if (weights[level] < threshold) return
  const message = args.map(stringify).join(' ').trimEnd()
  const tag = `[${level.toUpperCase()}]`
  const line = `\x1b[2m[${stamp()}]\x1b[0m \x1b[${colors[level]}m${tag}\x1b[0m ${message}\n`
  const stream = level === 'error' ? process.stderr : process.stdout
  stream.write(line)
}

const BANNER = String.raw`
888~~                                                        d8  
888___ 888  888 888-~\ 888  888 888-~88e             d88~\ _d88__
888    888  888 888    888  888 888  888            C888    888  
888    888  888 888    888  888 888  888             Y88b   888  
888    888  888 888    888  888 888  888 d88b         888D  888  
888    "88_-888 888    "88_-888 888  888 Y88P       \_88P   "88_/  
`

const logger = {
  levels: [...Object.keys(colors), 'silent'],
  level: () => current,
  setLevel(name) {
    if (!(name in weights)) throw new Error(`unknown log level: ${name}`)
    current = name
    threshold = weights[name]
    return current
  },
  debug: (...args) => write('debug', args),
  info: (...args) => write('info', args),
  notice: (...args) => write('notice', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args),
  send(text) {
    const line = String(text ?? '').replace(/\s+/g, ' ').trim()
    if (line) write('send', [line])
  },
  banner() {
    process.stdout.write(`\x1b[36m${BANNER}\x1b[0m\n`)
  }
}

export const waLogger = {
  level: 'debug',
  child: () => waLogger,
  trace: (...args) => logger.debug(...args),
  debug: (...args) => logger.debug(...args),
  info: (...args) => logger.debug(...args),
  warn: (...args) => logger.warn(...args),
  error: (...args) => logger.error(...args)
}

export default logger
