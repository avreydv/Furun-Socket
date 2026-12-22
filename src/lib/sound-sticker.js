import { proto, prepareWAMessageMedia, generateWAMessageFromContent } from 'baileys'

const AUDIO_FIELD_TAG = (26 << 3) | 2
const MAX_PENDING = 200
const pending = new Map()

const keyOf = (fileSha256) => Buffer.from(fileSha256).toString('base64')

const attachAudio = (fileSha256, bytes) => {
  if (pending.size >= MAX_PENDING) pending.delete(pending.keys().next().value)
  pending.set(keyOf(fileSha256), bytes)
}

let patched = false

const patchEncoder = () => {
  if (patched) return
  patched = true
  const sticker = proto.Message.StickerMessage
  const encode = sticker.encode
  sticker.encode = function (message, writer) {
    const result = encode.call(this, message, writer)
    if (message?.fileSha256) {
      const audio = pending.get(keyOf(message.fileSha256))
      if (audio) result.uint32(AUDIO_FIELD_TAG).bytes(audio)
    }
    return result
  }
}

const oggSeconds = (buffer) => {
  let last = -1
  let index = buffer.indexOf('OggS')
  while (index !== -1) {
    last = index
    index = buffer.indexOf('OggS', index + 4)
  }
  if (last === -1 || buffer.length < last + 14) return 1
  const seconds = Math.round(Number(buffer.readBigUInt64LE(last + 6)) / 48000)
  return Number.isFinite(seconds) ? Math.min(60, Math.max(1, seconds)) : 1
}

const isAnimated = (webp) => webp.includes(Buffer.from('ANIM'))

export const sendSoundSticker = async (sock, jid, { webp, ogg, contextInfo }) => {
  patchEncoder()
  const seconds = oggSeconds(ogg)
  const mimetype = 'audio/ogg; codecs=opus'

  const uploadedAudio = await prepareWAMessageMedia(
    { audio: ogg, mimetype, seconds },
    { upload: sock.waUploadToServer }
  )
  const uploadedSticker = await prepareWAMessageMedia(
    { sticker: webp, isAnimated: isAnimated(webp) },
    { upload: sock.waUploadToServer }
  )

  const audio = uploadedAudio.audioMessage
  const audioBytes = proto.Message.AudioMessage.encode(
    proto.Message.AudioMessage.create({
      url: audio.url,
      mimetype,
      fileSha256: audio.fileSha256,
      fileLength: audio.fileLength,
      seconds,
      ptt: true,
      mediaKey: audio.mediaKey,
      fileEncSha256: audio.fileEncSha256,
      directPath: audio.directPath,
      mediaKeyTimestamp: audio.mediaKeyTimestamp || Math.floor(Date.now() / 1000)
    })
  ).finish()

  const sticker = uploadedSticker.stickerMessage
  sticker.width = 512
  sticker.height = 512
  if (contextInfo) sticker.contextInfo = contextInfo
  attachAudio(sticker.fileSha256, audioBytes)

  const message = generateWAMessageFromContent(jid, { stickerMessage: sticker }, {})
  await sock.relayMessage(jid, message.message, { messageId: message.key.id })
  return message
}
