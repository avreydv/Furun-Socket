import sharp from 'sharp'
import { withStickerMeta } from '../lib/sticker-meta.js'
import config from '../../config.js'

const SIZE = 512
const PAD = 20

const escape = (text) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const wrap = (text, maxChars) => {
  const words = text.split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length > maxChars && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

const layout = (text) => {
  const limit = SIZE - PAD * 2
  for (let size = 200; size >= 20; size -= 2) {
    const maxChars = Math.max(1, Math.floor(limit / (size * 0.5)))
    const lines = wrap(text, maxChars)
    const widest = Math.max(...lines.map((line) => line.length)) * size * 0.5
    const height = lines.length * size
    if (widest <= limit && height <= limit) return { size, lines }
  }
  return { size: 20, lines: wrap(text, Math.floor(limit / 10)) }
}

export const render = async (text, { dark = false } = {}) => {
  const value = String(text ?? '').trim() || 'brat'
  const { size, lines } = layout(value)
  const top = SIZE / 2 - (lines.length * size) / 2
  const rows = lines
    .map(
      (line, index) =>
        `<text x="${SIZE / 2}" y="${top + size * (index + 0.8)}" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="${size}" fill="${dark ? '#ffffff' : '#000000'}" text-anchor="middle">${escape(line)}</text>`
    )
    .join('')
  const svg = `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg"><rect width="${SIZE}" height="${SIZE}" fill="${dark ? '#000000' : '#ffffff'}"/>${rows}</svg>`
  return sharp(Buffer.from(svg)).blur(2.5).png().toBuffer()
}

export default {
  name: 'brat',
  command: ['brat'],
  run: async ({ reply, sock, jid, args }) => {
    const dark = args.includes('--dark')
    const text = args.filter((arg) => arg !== '--dark').join(' ').trim()
    if (!text) {
      await reply('Usage: .brat <text> [--dark]')
      return
    }
    const png = await render(text, { dark })
    const webp = withStickerMeta(await sharp(png).webp({ quality: 80 }).toBuffer(), {
      name: '𝔉𝔲𝔯𝔲𝔫 𝔖𝔱.',
      publisher: '© Furun WhatsApp Automation'
    })
    const contextInfo = config.allowDoubleArrow ? { forwardingScore: 999, isForwarded: true } : undefined
    await sock.sendMessage(jid, contextInfo ? { sticker: webp, contextInfo } : { sticker: webp })
  }
}
