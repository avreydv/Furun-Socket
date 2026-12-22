import fs from 'node:fs'
import path from 'node:path'

const root = import.meta.dirname
const settingsPath = path.join(root, 'settings.ini')

const defaults = {
  'bot-name': 'Furun St.',
  prefix: '.',
  'log-level': 'info',
  'allow-double-arrow': 'true',
  'channel-link': '',
  'channel-name': '',
  'dm-only': 'true',
  'sticker-animated': 'true',
  owner: ''
}

const parse = (text) => {
  const result = {}
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) continue
    const index = trimmed.indexOf('=')
    if (index === -1) continue
    result[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim()
  }
  return result
}

let settings = {}

if (fs.existsSync(settingsPath)) {
  settings = parse(fs.readFileSync(settingsPath, 'utf8'))
}

const value = (key) => (key in settings ? settings[key] : defaults[key])
const bool = (key) => String(value(key)).toLowerCase() === 'true'
const list = (key) => String(value(key)).split(',').map((item) => item.trim()).filter(Boolean)

export const saveSetting = (key, newValue) => {
  const text = fs.existsSync(settingsPath) ? fs.readFileSync(settingsPath, 'utf8') : ''
  const lines = text.split(/\r?\n/)
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^\\s*${escaped}\\s*=`)
  const index = lines.findIndex((line) => pattern.test(line))
  const entry = `${key.padEnd(20)}= ${newValue}`
  if (index === -1) lines.push(entry)
  else lines[index] = entry
  fs.writeFileSync(settingsPath, `${lines.join('\n').replace(/\n+$/, '')}\n`)
  settings[key] = String(newValue)
}
const channelLink = String(value('channel-link')).trim()
const channelInvite = channelLink.includes('@newsletter')
  ? channelLink
  : channelLink.split('/channel/')[1]?.split(/[/?#]/)[0] ?? ''

export default {
  botName: String(value('bot-name')),
  prefix: String(value('prefix')),
  logLevel: String(value('log-level')),
  allowDoubleArrow: bool('allow-double-arrow'),
  channelInvite,
  channelName: String(value('channel-name')).trim(),
  dmOnly: bool('dm-only'),
  stickerAnimated: bool('sticker-animated'),
  owner: String(value('owner')).replace(/\D/g, ''),
  root,
  dataDir: path.join(root, 'data'),
  authDir: path.join(root, 'auth'),
  pluginsDir: path.join(root, 'src', 'plugins')
}
