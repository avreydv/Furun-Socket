import os from 'node:os'

let netCache = { data: null, at: 0 }
const NET_TTL = 300000

const network = async () => {
  if (netCache.data && Date.now() - netCache.at < NET_TTL) return netCache.data
  try {
    const res = await fetch('http://ip-api.com/json/', { signal: AbortSignal.timeout(3000) })
    if (!res.ok) throw new Error('request failed')
    const data = await res.json()
    netCache = { data, at: Date.now() }
    return data
  } catch {
    return netCache.data ?? {}
  }
}

const mb = (bytes) => (bytes / 1048576).toFixed(2)
const gb = (bytes) => (bytes / 1073741824).toFixed(2)

const uptime = (seconds) => {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`
}

const clock = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(new Date())
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? '00'
  return `${pick('hour')}:${pick('minute')}:${pick('second')}`
}

const mask = (ip) => {
  if (!ip) return '-'
  if (ip.includes(':')) return ip
  return ip.split('.').map((part, index) => (index < 2 ? part : '***')).join('.')
}

export default {
  name: 'status',
  command: ['status'],
  run: async ({ reply, t0 }) => {
    const started = performance.now()
    const latency = t0 ? started - t0 : performance.now() - started

    const net = await network()
    const memory = process.memoryUsage()
    const total = os.totalmem()
    const free = os.freemem()

    const text = `> ꜰᴜʀᴜɴ ꜱʏꜱᴛᴇᴍ

⚡ ʀᴇꜱᴘᴏɴꜱᴇ : ${latency.toFixed(2)} ms

> ᴅᴇᴠɪᴄᴇ
📟 ʜᴏꜱᴛ : ${os.hostname()}
📱 ᴍᴏᴅᴇʟ : -
⚙️ ᴄᴏʀᴇꜱ : ${os.cpus().length} core / ${os.arch()}
💻 ᴘʟᴀᴛꜰᴏʀᴍ : ${os.platform()} ${os.release()}

> ɴᴇᴛᴡᴏʀᴋ
🌐 ɪᴘ : ${mask(net.query)}
📍 ʀᴇɢɪᴏɴ : ${net.city ? `${net.city} ${net.countryCode}` : '-'}
🛰️ ɪꜱᴘ : ${net.as || net.isp || '-'}

> ʀᴜɴᴛɪᴍᴇ
⏱️ ᴏꜱ : ${uptime(os.uptime())}
🤖 ʙᴏᴛ : ${uptime(process.uptime())}
📦 ɴᴏᴅᴇ : ${process.version}

> ᴍᴇᴍᴏʀʏ
📊 ʀꜱꜱ : ${mb(memory.rss)} MB · ʜᴇᴀᴘ : ${mb(memory.heapUsed)} / ${mb(memory.heapTotal)} MB
🧠 ʀᴀᴍ : ${gb(total - free)} / ${gb(total)} GB

> ᴘʀᴏᴄᴇꜱꜱ
🆔 ᴘɪᴅ : ${process.pid}
⚙️ ᴠ8 : ${process.versions.v8}
🕒 ᴛɪᴍᴇ : ${clock()} WIB

> © \`Furun WhatsApp Automation\``

    await reply(text)
  }
}
