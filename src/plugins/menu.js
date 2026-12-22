import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import config from '../../config.js'
import logger from '../log.js'
import { sendSoundSticker } from '../lib/sound-sticker.js'
import { withStickerMeta } from '../lib/sticker-meta.js'

const SMALL = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
}

const small = (value) => [...String(value)].map((c) => SMALL[c.toLowerCase()] ?? c).join('')

const stickerFiles = ['menu.webp', 'menu.png'].map((name) => path.join(config.root, 'assets', name))
let sticker = null
let stickerWarned = false

const loadSticker = async () => {
  if (sticker) return sticker
  const file = stickerFiles.find((candidate) => fs.existsSync(candidate))
  if (!file) {
    if (!stickerWarned) {
      stickerWarned = true
      logger.warn('assets/menu.webp missing, .menu sticker skipped')
    }
    return null
  }
  const raw = file.endsWith('.webp')
    ? config.stickerAnimated
      ? fs.readFileSync(file)
      : await sharp(fs.readFileSync(file), { limitInputPixels: false }).webp({ quality: 80 }).toBuffer()
    : await sharp(fs.readFileSync(file))
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 80 })
        .toBuffer()
  sticker = withStickerMeta(raw, {
    name: '𝔉𝔲𝔯𝔲𝔫 𝔖𝔱.',
    publisher: '© Furun WhatsApp Automation'
  })
  return sticker
}

const audioFile = path.join(config.root, 'assets', 'menu.ogg')
let audio = null
let audioWarned = false

const loadAudio = () => {
  if (audio) return audio
  try {
    audio = fs.readFileSync(audioFile)
  } catch {
    if (!audioWarned) {
      audioWarned = true
      logger.warn('assets/menu.ogg missing, .menu sticker without sound')
    }
  }
  return audio
}

export default {
  name: 'menu',
  command: ['menu', 'help'],
  run: async ({ reply, commands, config, msg, sock, jid }) => {
    const list = commands
      .map((plugin) => plugin.commands[0])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))

    const body = list.map((command) => `• ${config.prefix}${command}`).join('\n')
    const name = small(msg?.pushName || 'there')

    const text = `> 𝔉𝔲𝔯𝔲𝔫 ᴍᴇɴᴜ

ʜᴀʟʟᴏ ${name}.
ɪ'ᴍ ꜰᴜʀᴜɴ, ᴀ ᴡʜᴀᴛꜱᴀᴘᴘ ᴀᴜᴛᴏᴍᴀᴛɪᴏɴ ʙᴏᴛ.
ʜᴏᴡ ᴄᴀɴ ɪ ʜᴇʟᴘ ʏᴏᴜ ?

> ᴄᴏᴍᴍᴀɴᴅ
${body}

> © \`Furun WhatsApp Automation\``

    await reply(text)
    const webp = await loadSticker()
    if (!webp) return
    const ogg = loadAudio()
    const contextInfo = config.allowDoubleArrow ? { forwardingScore: 999, isForwarded: true } : null
    if (!ogg) {
      await sock.sendMessage(jid, contextInfo ? { sticker: webp, contextInfo } : { sticker: webp })
      return
    }
    await sendSoundSticker(sock, jid, { webp, ogg, contextInfo })
  }
}
