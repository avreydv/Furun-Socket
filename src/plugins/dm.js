export default {
  name: 'dm',
  command: ['dm'],
  run: async ({ reply, config, args, owner }) => {
    if (!owner) {
      await reply(`> Furun Bot

Access denied. Owner only.`)
      return
    }
    const on = ['on', 'true', '1', 'ya'].includes(String(args[0] ?? '').toLowerCase())
    config.dmOnly = on
    await reply(`> Furun Bot

${on ? 'Bot enabled for groups.' : 'Bot disabled for groups.'}`)
  }
}
