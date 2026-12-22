import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import sharp from 'sharp'
import ffmpegStatic from 'ffmpeg-static'
import { downloadContentFromMessage } from 'baileys'
import { withStickerMeta } from '../lib/sticker-meta.js'
import { sendSoundSticker } from '../lib/sound-sticker.js'
import config from '../../config.js'

const runFFmpeg = promisify(execFile)
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'furun-sticker-'))
const MEDIA = { imageMessage: 'image', videoMessage: 'video' }
const MAX_STICKER = 1024 * 1024
const PROFILES = [
  { quality: 40, fps: 12 },
  { quality: 30, fps: 10 },
  { quality: 20, fps: 8 }
]

const unwrap = (message) =>
  message?.viewOnceMessage?.message ??
  message?.viewOnceMessageV2?.message ??
  message?.ephemeralMessage?.message ??
  message

export const mediaFrom = (message) => {
  const direct = unwrap(message)
  for (const [type, mediaType] of Object.entries(MEDIA)) {
    if (direct?.[type]) return { content: direct[type], mediaType }
  }
  const quoted = unwrap(direct?.extendedTextMessage?.contextInfo?.quotedMessage)
  for (const [type, mediaType] of Object.entries(MEDIA)) {
    if (quoted?.[type]) return { content: quoted[type], mediaType }
  }
  return null
}

const download = async (content, mediaType) => {
  const stream = await downloadContentFromMessage(content, mediaType)
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

const stamp = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`

export const toSticker = async (buffer, mediaType) => {
  if (mediaType !== 'video') {
    return sharp(buffer, { limitInputPixels: false })
      .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 80 })
      .toBuffer()
  }

  const id = stamp()
  const input = path.join(tempDir, `in-${id}.mp4`)
  fs.writeFileSync(input, buffer)
  try {
    let last = null
    for (const profile of PROFILES) {
      const output = path.join(tempDir, `out-${id}.webp`)
      await runFFmpeg(ffmpegStatic, [
        '-y', '-i', input, '-an', '-t', '6',
        '-vf', `fps=${profile.fps},scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
        '-c:v', 'libwebp_anim', '-q:v', String(profile.quality), '-loop', '0', output
      ])
      last = fs.readFileSync(output)
      fs.rmSync(output, { force: true })
      if (last.length <= MAX_STICKER) return last
    }
    return last
  } finally {
    fs.rmSync(input, { force: true })
  }
}

export const audioFrom = async (buffer) => {
  const id = stamp()
  const input = path.join(tempDir, `audio-${id}.mp4`)
  const output = path.join(tempDir, `audio-${id}.ogg`)
  fs.writeFileSync(input, buffer)
  try {
    await runFFmpeg(ffmpegStatic, [
      '-y', '-i', input, '-map', '0:a:0?', '-vn', '-t', '6',
      '-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-ac', '1', '-f', 'ogg', output
    ])
    if (!fs.existsSync(output) || fs.statSync(output).size < 100) return null
    return fs.readFileSync(output)
  } catch {
    return null
  } finally {
    fs.rmSync(input, { force: true })
    fs.rmSync(output, { force: true })
  }
}

export default {
  name: 'sticker',
  command: ['s', 'sticker'],
  run: async ({ reply, sock, msg, jid, args }) => {
    const media = mediaFrom(msg.message)
    if (!media) {
      await reply('Send a photo or video, or reply to one with .s')
      return
    }
    let buffer
    let webp
    try {
      buffer = await download(media.content, media.mediaType)
      webp = await toSticker(buffer, media.mediaType)
    } catch (err) {
      await reply(`Failed to make sticker: ${err.message}`)
      return
    }
    const meta = withStickerMeta(webp, {
      name: '𝔉𝔲𝔯𝔲𝔫 𝔖𝔱.',
      publisher: '© Furun WhatsApp Automation'
    })
    const contextInfo = config.allowDoubleArrow ? { forwardingScore: 999, isForwarded: true } : undefined
    const ogg = media.mediaType === 'video' && !args.includes('--no-audio') ? await audioFrom(buffer) : null
    if (ogg) {
      await sendSoundSticker(sock, jid, { webp: meta, ogg, contextInfo })
      return
    }
    await sock.sendMessage(jid, contextInfo ? { sticker: meta, contextInfo } : { sticker: meta })
  }
}
