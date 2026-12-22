import config, { saveSetting } from '../../config.js'
import { phoneOf } from '../lib/owner.js'

const NAME = 'Furun'

const vcard = (number) => `BEGIN:VCARD
VERSION:3.0
FN:${NAME}
ORG:${NAME}
TEL;type=CELL;type=VOICE;waid=${number}:+${number}
END:VCARD`

export default {
  name: 'owner',
  command: ['owner'],
  run: async ({ sock, jid, msg, reply, args, owner, sender }) => {
    if (String(args[0] ?? '').toLowerCase() === 'set') {
      if (!owner) {
        await reply('Access denied. Owner only.')
        return
      }
      const number = args.slice(1).join('').replace(/\D/g, '') || phoneOf(sender)
      if (!number) {
        await reply('Usage: .owner set <nomor>')
        return
      }
      saveSetting('owner', number)
      config.owner = number
      await reply(`> Furun Owner\n\nOwner updated: +${number}`)
      return
    }

    const number = config.owner
    if (!number) {
      await reply('> Furun Owner\n\nBelum diatur. Gunakan .owner set <nomor>')
      return
    }

    await reply(`> ꜰᴜʀᴜɴ ᴏᴡɴᴇʀ

ɴᴀᴍᴇ : ${NAME}
ɴᴜᴍʙᴇʀ : +${number}
ᴡʜᴀᴛꜱᴀᴘᴘ : wa.me/${number}

> ɪɴꜰᴏ
ᴄᴀᴛᴀᴛᴀɴ : hubungi untuk pertanyaan, laporan bug, atau kerja sama.

> © \`Furun WhatsApp Automation\``)
    await sock.sendMessage(
      jid,
      { contacts: { displayName: NAME, contacts: [{ vcard: vcard(number) }] } },
      { quoted: msg }
    )
  }
}
