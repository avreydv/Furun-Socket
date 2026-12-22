# Furun Socket

Furun Socket is a lightweight WhatsApp automation bot built with Node.js and Baileys. It connects to WhatsApp through a linked account, loads commands from a plugin folder, and stores user and group statistics in simple JSON files.

## Features

- Connects to WhatsApp using Baileys with QR code login and automatic reconnect.
- Plugin based command system with hot reload support.
- Built-in commands for menu, ping, status, owner info, stickers, and brat stickers.
- Converts images and videos into WhatsApp stickers, including animated stickers with audio.
- Stores user and group data as local JSON files.
- Configured through a simple INI file.

## Requirements

- Node.js 20 or newer
- npm
- A WhatsApp account to link with the bot

## Installation

```bash
git clone https://github.com/avreydv/Furun-Socket.git
cd Furun-Socket
npm install
npm start
```

On first run, a QR code appears in the terminal. Scan it from WhatsApp under Linked Devices to log the bot in. The login session is saved in the `auth` folder, and the bot reconnects automatically if the connection drops.

## Configuration

Bot settings live in `settings.ini`. The table below lists every available key.

| Key | Description | Default |
| --- | --- | --- |
| `bot-name` | Bot display name | `Furun St.` |
| `prefix` | Command prefix | `.` |
| `log-level` | Log level: `debug`, `info`, `notice`, `warn`, `error`, or `silent` | `info` |
| `allow-double-arrow` | Add forwarded metadata to bot replies | `true` |
| `channel-link` | WhatsApp channel link | empty |
| `channel-name` | Channel display name | empty |
| `dm-only` | Only respond to owner in group chats | `true` |
| `sticker-animated` | Keep animated stickers as-is | `true` |
| `owner` | Owner phone number in international format, digits only | empty |

Set `owner` in `settings.ini` before starting the bot. The owner can also update it from WhatsApp with `.owner set <number>`.

## Commands

| Command | Description |
| --- | --- |
| `.menu`, `.help` | Show all available commands |
| `.ping`, `.p` | Check response time |
| `.status` | Show system and network status |
| `.owner` | Show owner contact |
| `.owner set <number>` | Update owner number (owner only) |
| `.s`, `.sticker` | Convert an image or video into a sticker |
| `.brat <text>` | Create a brat style sticker |
| `.dm on`, `.dm off` | Enable or disable group responses (owner only) |
| `.log all`, `.log on`, `.log off` | Change log level (owner only) |

## Project Structure

```
assets/          Static files used by the bot
src/handlers/    Message handling and plugin loading
src/lib/         Shared helper modules
src/plugins/     Command implementations
config.js        Settings loader
index.js         Bot entry point
settings.ini     Bot configuration
```

## Data and Session

- `auth/` stores the WhatsApp login session. Keep this folder private and never commit or share it.
- `data/` stores user and group statistics created by the bot.
- `node_modules/` contains installed dependencies.

The `auth`, `data`, and `node_modules` folders are listed in `.gitignore`.

## Custom Plugins

Add a new command by creating a file inside `src/plugins/`. Each plugin exports a `command` list and a `run` function:

```js
export default {
  name: 'example',
  command: ['example'],
  run: async ({ reply }) => {
    await reply('Hello from example plugin')
  }
}
```

Plugins are loaded automatically at startup and reloaded when the file changes.

## License

ISC. See the [LICENSE](LICENSE) file for details.
