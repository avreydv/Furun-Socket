export default {
  name: 'ping',
  command: ['ping', 'p'],
  run: async ({ reply, db, jid, isGroup, t0 }) => {
    const started = performance.now()
    const latency = t0 ? started - t0 : 0
    const data = db.get(isGroup ? 'groups' : 'users', jid)

    const text = `> ꜰᴜʀᴜɴ ᴘɪɴɢ

⚡ ʀᴇꜱᴘᴏɴꜱᴇ : ${latency.toFixed(2)} ms

> ᴍᴇꜱꜱᴀɢᴇ
📨 ᴛᴏᴛᴀʟ : ${data.messages ?? 0}

> © \`Furun WhatsApp Automation\``

    await reply(text)
  }
}
