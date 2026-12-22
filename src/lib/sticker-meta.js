const EXIF_HEADER = Buffer.from([
  0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
  0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
])

const buildExif = ({ name, publisher, id }) => {
  const body = Buffer.from(
    JSON.stringify({
      'sticker-pack-id': id,
      'sticker-pack-name': name,
      'sticker-pack-publisher': publisher,
      emojis: []
    }),
    'utf8'
  )
  const exif = Buffer.concat([EXIF_HEADER, body])
  exif.writeUInt32LE(body.length, 14)
  return exif
}

const readChunks = (webp) => {
  const end = 8 + webp.readUInt32LE(4)
  const chunks = []
  let offset = 12
  while (offset + 8 <= end) {
    const fourcc = webp.toString('ascii', offset, offset + 4)
    const size = webp.readUInt32LE(offset + 4)
    chunks.push({ fourcc, payload: Buffer.from(webp.subarray(offset + 8, offset + 8 + size)) })
    offset += 8 + size + (size & 1)
  }
  return chunks
}

const writeChunks = (chunks) => {
  const parts = []
  let total = 4
  for (const chunk of chunks) {
    const padding = chunk.payload.length & 1 ? 1 : 0
    const head = Buffer.alloc(8)
    head.write(chunk.fourcc, 0, 'ascii')
    head.writeUInt32LE(chunk.payload.length, 4)
    parts.push(head, chunk.payload, Buffer.alloc(padding))
    total += 8 + chunk.payload.length + padding
  }
  const out = Buffer.alloc(8 + total)
  out.write('RIFF', 0, 'ascii')
  out.writeUInt32LE(total, 4)
  out.write('WEBP', 8, 'ascii')
  Buffer.concat(parts).copy(out, 12)
  return out
}

const canvasSize = (chunks) => {
  const vp8 = chunks.find((chunk) => chunk.fourcc === 'VP8 ')
  if (vp8 && vp8.payload.length >= 10) {
    return {
      width: vp8.payload.readUInt16LE(6) & 0x3fff,
      height: vp8.payload.readUInt16LE(8) & 0x3fff
    }
  }
  const vp8l = chunks.find((chunk) => chunk.fourcc === 'VP8L')
  if (vp8l && vp8l.payload.length >= 5) {
    const bits = vp8l.payload.readUInt32LE(1)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return null
}

const ensureVp8x = (chunks) => {
  const existing = chunks.find((chunk) => chunk.fourcc === 'VP8X')
  if (existing) {
    existing.payload[0] |= 0x08
    return
  }
  const size = canvasSize(chunks)
  if (!size) return
  const alpha = chunks.some((chunk) => chunk.fourcc === 'ALPH')
  const payload = Buffer.alloc(10)
  payload[0] = 0x08 | (alpha ? 0x10 : 0)
  payload.writeUIntLE(size.width - 1, 4, 3)
  payload.writeUIntLE(size.height - 1, 7, 3)
  chunks.unshift({ fourcc: 'VP8X', payload })
}

export const withStickerMeta = (webp, { name, publisher, id = 'com.furun.sticker' }) => {
  if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') return webp
  const chunks = readChunks(webp).filter((chunk) => chunk.fourcc !== 'EXIF')
  ensureVp8x(chunks)
  chunks.push({ fourcc: 'EXIF', payload: buildExif({ name, publisher, id }) })
  return writeChunks(chunks)
}
