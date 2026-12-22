import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import db from '../db.js'
import logger from '../log.js'
import { registry } from './registry.js'
import { isOwner } from '../lib/owner.js'
import config from '../../config.js'

const buttonText = (message) => {
  const id = message?.buttonsResponseMessage?.selectedButtonId
  if (id) return id
  const list = message?.listResponseMessage?.singleSelectReply?.selectedRowId
  if (list) return list
  const template = message?.templateButtonReplyMessage?.selectedId
  if (template) return template
  const params = message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (!params) return ''
  try {
    return JSON.parse(params)?.id ?? ''
  } catch {
    return ''
  }
}

const textOf = (message) =>
  message?.conversation ??
  message?.extendedTextMessage?.text ??
  message?.imageMessage?.caption ??
  message?.videoMessage?.caption ??
  message?.documentMessage?.caption ??
  buttonText(message) ??
  ''

const resolveSender = async (sock, msg, jid, isGroup) => {
  const candidates = isGroup
    ? [msg.key.participantAlt, msg.key.participant, msg.key.remoteJidAlt]
    : [msg.key.remoteJidAlt, msg.key.remoteJid]
  const direct = candidates.find((candidate) => candidate?.endsWith('@s.whatsapp.net'))
  if (direct) return direct
  const lid = candidates.find((candidate) => candidate?.endsWith('@lid'))
  if (!lid) return candidates.find(Boolean) ?? jid
  try {
    return (await sock.signalRepository?.lidMapping?.getPNForLID(lid)) ?? lid
  } catch {
    return lid
  }
}

const ownJid = (sock) => (sock.user?.id ?? '').replace(/:\d+@/, '@')

const commandList = () => {
  const seen = new Set()
  const list = []
  for (const entry of registry.values()) {
    if (seen.has(entry.plugin)) continue
    seen.add(entry.plugin)
    list.push({ name: entry.plugin.name, commands: [].concat(entry.plugin.command) })
  }
  return list
}

const attachment = fs.readFileSync(path.join(config.root, 'assets', 'furun-st.png'))
const attachName = '𝔉𝔲𝔯𝔲𝔫 𝔖𝔱.png'
const thumbnail = await sharp(attachment).resize({ width: 100 }).jpeg({ quality: 60 }).toBuffer()

let newsletter

const resolveNewsletter = async (sock) => {
  if (!config.channelInvite) return null
  if (newsletter !== undefined) return newsletter
  try {
    const meta = await sock.newsletterMetadata('invite', config.channelInvite)
    newsletter = meta?.id ? { id: meta.id, name: config.channelName || meta.name || config.botName } : null
    if (newsletter) logger.notice(`channel resolved: ${newsletter.name}`)
  } catch (err) {
    logger.warn(`channel resolve failed: ${err.message}`)
    return null
  }
  return newsletter
}

const send = async (sock, jid, content, quoted) => {
  const caption = typeof content === 'string' ? content : content.text ?? content.caption ?? ''
  const payload = { document: attachment, mimetype: 'image/png', fileName: attachName, caption, jpegThumbnail: thumbnail }
  const contextInfo = {}
  if (config.allowDoubleArrow) {
    contextInfo.forwardingScore = 999
    contextInfo.isForwarded = true
  }
  const channel = await resolveNewsletter(sock)
  if (channel) {
    contextInfo.forwardedNewsletterMessageInfo = {
      newsletterJid: channel.id,
      newsletterName: channel.name,
      serverMessageId: 1
    }
  }
  if (Object.keys(contextInfo).length) payload.contextInfo = contextInfo
  await sock.sendMessage(jid, payload, quoted ? { quoted } : undefined)
}

const react = async (sock, key, text) => {
  try {
    await sock.sendMessage(key.remoteJid, { react: { text, key } })
  } catch (err) {
    logger.warn(`reaction failed: ${err.message}`)
  }
}

const trackSent = (sock, keys) =>
  new Proxy(sock, {
    get(target, prop) {
      if (prop === 'sendMessage') {
        return async (...args) => {
          const out = await target.sendMessage(...args)
          if (out?.key) keys.push(out.key)
          return out
        }
      }
      if (prop === 'relayMessage') {
        return async (jid, message, options) => {
          const out = await target.relayMessage(jid, message, options)
          keys.push({ remoteJid: jid, id: options?.messageId, fromMe: true })
          return out
        }
      }
      const value = Reflect.get(target, prop, target)
      return typeof value === 'function' ? value.bind(target) : value
    }
  })

const handle = async (sock, msg) => {
  if (!msg.message) return
  const jid = msg.key.remoteJid
  if (!jid || jid === 'status@broadcast') return
  const text = textOf(msg.message)
  if (!text) return

  const isGroup = jid.endsWith('@g.us')
  const sender = msg.key.fromMe ? ownJid(sock) || jid : await resolveSender(sock, msg, jid, isGroup)
  const owner = msg.key.fromMe || (await isOwner(sock, sender))
  const kind = isGroup ? 'groups' : 'users'

  db.patch(kind, jid, (data) => {
    data.messages = (data.messages ?? 0) + 1
    data.lastSeen = Date.now()
    if (!isGroup && msg.pushName) data.name = msg.pushName
  })

  if (config.dmOnly && isGroup && !owner) return
  if (!text.startsWith(config.prefix)) return
  const [word, ...args] = text.slice(config.prefix.length).trim().split(/\s+/)
  if (!word) return
  const command = word.toLowerCase()
  const entry = registry.get(command)
  if (!entry) return

  logger.send(`${config.prefix}${command} <- ${String(sender).split('@')[0].split(':')[0]}`)
  await react(sock, msg.key, '⌛')

  const sentKeys = []
  const tracked = trackSent(sock, sentKeys)

  const ctx = {
    sock: tracked,
    msg,
    t0: performance.now(),
    jid,
    sender,
    owner,
    isGroup,
    text,
    command,
    args,
    config,
    log: logger,
    db,
    commands: commandList(),
    reply: (content) => send(tracked, jid, content, msg)
  }

  try {
    await entry.plugin.run(ctx)
    await react(sock, msg.key, '')
    const target = sentKeys.at(-1)
    if (target) await react(sock, target, '🛎️')
  } catch (err) {
    logger.error(err)
    await react(sock, msg.key, '')
  }
}

export { handle }
export default { handle }
