import config from '../../config.js'

export const phoneOf = (jid) => String(jid ?? '').split('@')[0].split(':')[0].replace(/\D/g, '')

export const isOwner = async (sock, jid) => {
  if (phoneOf(jid) === config.owner) return true
  if (!String(jid ?? '').endsWith('@lid')) return false
  try {
    const pn = await sock.signalRepository?.lidMapping?.getPNForLID(jid)
    return phoneOf(pn) === config.owner
  } catch {
    return false
  }
}
