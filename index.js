import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from 'baileys'
import qrcode from 'qrcode-terminal'
import config from './config.js'
import logger, { waLogger } from './src/log.js'
import db from './src/db.js'
import { start as startRegistry } from './src/handlers/registry.js'
import { handle } from './src/handlers/message.js'

let restarting = false

const connect = async () => {
  restarting = false
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir)
  let version
  try {
    version = (await fetchLatestBaileysVersion()).version
  } catch {
    version = undefined
  }

  const options = {
    auth: state,
    logger: waLogger,
    markOnlineOnConnect: false,
    browser: ['Furun St.', 'Chrome', '1.0.0']
  }
  if (version) options.version = version

  const sock = makeWASocket(options)

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update
    if (qr) qrcode.generate(qr, { small: true })
    if (connection === 'open') logger.notice('connected')
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode
      if (code === DisconnectReason.loggedOut) {
        logger.error('session logged out, delete the auth folder and restart')
        db.flush()
        process.exit(1)
      }
      if (restarting) return
      restarting = true
      logger.warn(`connection closed (${code ?? 'unknown'}), reconnecting`)
      setTimeout(connect, 2000)
    }
  })

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) handle(sock, msg).catch((err) => logger.error(err))
  })
}

const shutdown = (signal) => {
  logger.notice(`shutdown (${signal}), flushing data`)
  db.flush()
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('unhandledRejection', (err) => logger.error(err))
process.on('uncaughtException', (err) => logger.error(err))

logger.banner(config.botName)
await startRegistry()
await connect()
