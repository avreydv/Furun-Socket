# Furun Socket

WhatsApp automation bot built with Node.js and Baileys. Furun Socket is a lightweight, plugin-based WhatsApp bot with sticker tools, owner controls, and simple JSON storage.

## Features

- WhatsApp connection via Baileys with QR login and auto reconnect
- Plugin system with hot reload
- Built-in commands: menu, ping, status, owner, sticker, brat, dm, log
- Sticker generator from image or video with audio support
- Simple JSON-based user and group data store
- INI configuration via `settings.ini`

## Requirements

- Node.js >= 20
- npm
- A WhatsApp account to link

## Installation

```bash
git clone https://github.com/avreydv/Furun-Socket.git
cd Furun-Socket
npm install
npm start
```

Scan the QR code shown in the terminal to connect the bot.

## Configuration

Edit `settings.ini`:

| Key | Description | Default |
| --- | --- | --- |
| `bot-name` | Bot display name | `Furun St.` |
| `prefix` | Command prefix | `.` |
| `log-level` | Log level (`debug`, `info`, `notice`, `warn`, `error`, `silent`) | `info` |
| `allow-double-arrow` | Add forwarded metadata on replies | `true` |
| `channel-link` | WhatsApp channel link | empty |
| `channel-name` | Channel display name | empty |
| `dm-only` | Only respond to owner in groups | `true` |
| `sticker-animated` | Keep animated stickers as-is | `true` |
| `owner` | Owner phone number, digits only | empty |

Set the owner phone number in `settings.ini` before starting the bot. Owner can also update it from WhatsApp with `.owner set <number>`.

## Commands

| Command | Description |
| --- | --- |
| `.menu`, `.help` | Show available commands |
| `.ping`, `.p` | Check response time |
| `.status` | Show system and network status |
| `.owner` | Show owner contact |
| `.owner set <number>` | Set owner number (owner only) |
| `.s`, `.sticker` | Convert image or video to sticker |
| `.brat <text>` | Create brat sticker |
| `.dm on\|off` | Toggle group responses (owner only) |
| `.log all\|on\|off` | Set log level (owner only) |

## Project Structure

```
.
├── assets/              # Sticker, audio, and icon assets
├── src/
│   ├── handlers/        # Message handler and plugin registry
│   ├── lib/             # Helper modules
│   └── plugins/         # Bot commands
├── config.js            # Settings loader
├── index.js             # Bot entry point
└── settings.ini         # Bot configuration
```

## License

ISC - see [LICENSE](LICENSE)
