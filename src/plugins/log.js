export default {
  name: 'log',
  command: ['log'],
  run: async ({ reply, log, args, owner }) => {
    if (!owner) {
      await reply('> Furun Log\n\nAccess denied. Owner only.')
      return
    }
    const mode = String(args[0] ?? '').toLowerCase()
    if (mode === 'all') {
      log.setLevel('debug')
    } else if (mode === 'on') {
      log.setLevel('info')
    } else if (mode === 'off') {
      log.setLevel('silent')
    } else {
      await reply(`> Furun Log\n\nUsage: .log all | on | off\nCurrent: ${log.level()}`)
      return
    }
    await reply(`> Furun Log\n\nLevel: ${log.level()}`)
  }
}
