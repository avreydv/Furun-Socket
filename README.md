# Furun Socket

Furun Socket is a lightweight WhatsApp automation bot built with Node.js and Baileys. It connects to WhatsApp through a linked account, loads commands from the `src/plugins` folder, and stores basic user and group statistics in local JSON files.

## Table of Contents

- [At a Glance](#at-a-glance)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Requirements](#requirements)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Commands](#commands)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Data and Security](#data-and-security)
- [Custom Plugins](#custom-plugins)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Credits](#credits)
- [License](#license)

## At a Glance

| Item | Value |
| --- | --- |
| Language | JavaScript, ES modules |
| Runtime | Node.js 20 or newer |
| WhatsApp client | Baileys |
| Configuration | `settings.ini` |
| Storage | Local JSON files under `data/` |
| License | ISC |

## Features

- QR code login through Baileys with automatic reconnect.
- Plugin based command system with hot reload support.
- Built-in commands for menu, ping, status, owner info, log level, group mode, stickers, and brat stickers.
- Converts images and videos into WhatsApp stickers, including animated stickers with audio.
- Local JSON storage for user and group statistics.
- Simple INI configuration through `settings.ini`.

## Tech Stack

| Component | Role |
| --- | --- |
| Node.js | JavaScript runtime |
| Baileys | WhatsApp Web connection |
| sharp | Image resizing and WebP conversion |
| ffmpeg-static | Video and audio conversion for stickers |
| chokidar | Plugin folder watcher for hot reload |
| qrcode-terminal | QR code display during login |

## Requirements

- Node.js 20 or newer
- npm
- A WhatsApp account to link with the bot

## Quick Start

1. Clone the repository and enter the project folder:

```bash
git clone https://github.com/avreydv/Furun-Socket.git
cd Furun-Socket
```

2. Install dependencies:

```bash
npm install
```

3. Open `settings.ini` and set the `owner` phone number.

4. Start the bot:

```bash
npm start
```

5. On first run, a QR code appears in the terminal. Open WhatsApp on your phone, go to Linked Devices, and scan the code.

The login session is saved in the `auth` folder and reused on later runs. If the connection drops, the bot reconnects automatically.

## Configuration

Settings live in `settings.ini`. Defaults are defined in `config.js`.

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

Example configuration:

```ini
bot-name            = Furun St.
prefix              = .
log-level           = info
allow-double-arrow  = true
channel-link        =
channel-name        =
dm-only             = true
sticker-animated    = true
owner               = 62812xxxxxxx
```

> The `owner` value must use the country code without `+`, spaces, or dashes. The owner can also update it from WhatsApp with `.owner set <number>`, which writes the new number to `settings.ini`.

## Commands

The default prefix is `.`. If you change `prefix` in `settings.ini`, use the new prefix for all commands.

### General Commands

| Command | Description |
| --- | --- |
| `.menu`, `.help` | Show the command list and send the menu sticker |
| `.ping`, `.p` | Show response time and total messages |
| `.status` | Show host, network, runtime, memory, and process info |

### Owner Commands

| Command | Description |
| --- | --- |
| `.owner` | Show the owner contact card |
| `.owner set <number>` | Update the owner number in `settings.ini` |
| `.dm on`, `.dm off` | Toggle group response mode |
| `.log all`, `.log on`, `.log off` | Change log level |

All commands in this section require owner access.

### Sticker Commands

| Command | Description |
| --- | --- |
| `.s`, `.sticker` | Convert an image or video into a sticker; add `--no-audio` to skip audio on video stickers |
| `.brat <text>` | Create a brat style sticker; add `--dark` for dark mode |

> When `dm-only` is enabled, commands in group chats are ignored unless they come from the owner.

## Project Structure

```
assets/                Menu sticker, sound, and icon files
src/
  handlers/
    message.js         Message parsing, command routing, reply tracking
    registry.js        Plugin loading and hot reload
  lib/
    owner.js           Owner number check
    sound-sticker.js   Sticker with audio sender
    sticker-meta.js    WebP EXIF metadata helper
  plugins/
    brat.js            .brat command
    dm.js              .dm command
    log.js             .log command
    menu.js            .menu and .help command
    owner.js           .owner command
    ping.js            .ping command
    status.js          .status command
    sticker.js         .s and .sticker command
  db.js                JSON data store
  log.js               Logger and startup banner
config.js              Settings loader and writer
index.js               Entry point and WhatsApp connection
settings.ini           Bot configuration
```

## How It Works

1. `index.js` loads the settings, starts the plugin registry, and connects to WhatsApp using Baileys.
2. `src/handlers/registry.js` reads all files in `src/plugins` and registers each command name. Files are watched and reloaded when changed.
3. `src/handlers/message.js` reads incoming messages, checks whether the sender is the owner, routes commands to the matching plugin, and tracks replies with reactions.
4. Plugins receive a context object with socket, message, chat, sender, and helper fields. The full list is available in [Custom Plugins](#custom-plugins).
5. `src/db.js` stores user and group counters under `data/users` and `data/groups` as JSON files.

## Data and Security

| Path | Purpose | Tracked by git |
| --- | --- | --- |
| `auth/` | WhatsApp login session | No |
| `data/` | User and group statistics | No |
| `node_modules/` | Installed dependencies | No |
| `settings.ini` | Bot configuration | Yes |

> Never share or commit the `auth` folder. It contains your WhatsApp login session.

Avoid committing your real owner number in `settings.ini` if you do not want it public. The runtime folders above are listed in `.gitignore`.

## Custom Plugins

Add a new command by creating a file inside `src/plugins/`. Each plugin exports a `command` list and a `run` function:

```js
export default {
  name: 'example',
  command: ['example', 'ex'],
  run: async ({ reply, args }) => {
    await reply(`Example: ${args.join(' ') || 'no arguments'}`)
  }
}
```

Plugins are loaded automatically at startup and reloaded when the file changes. Unhandled plugin errors are logged and the command is stopped, so handle expected errors inside `run`.

The `run` function receives a context object with these fields:

| Field | Description |
| --- | --- |
| `sock` | Active WhatsApp socket |
| `msg` | Incoming message object |
| `jid` | Chat id where the command was sent |
| `sender` | Sender phone based id |
| `owner` | True when the sender is the owner |
| `isGroup` | True when the chat is a group |
| `args` | Command arguments as a string array |
| `command` | Command name without the prefix |
| `text` | Full message text |
| `config` | Loaded settings object |
| `log` | Logger instance |
| `db` | JSON data store |
| `commands` | Registered command list |
| `reply` | Send a reply to the current chat |

## Verification

The repository includes a GitHub Actions workflow in `.github/workflows/main.yml`. It runs on every push and pull request and performs these checks with Node.js 20, 22, 24, and 26:

- Installs dependencies with `npm ci`.
- Checks every JavaScript file syntax with `node --check`.
- Imports every module except `index.js` to verify dependencies and plugins load correctly.

Run the import check locally with:

```bash
node .github/workflows/verify.mjs
```

## Troubleshooting

| Issue | What to check |
| --- | --- |
| QR code does not appear | Make sure no other instance is using the same `auth` folder, then restart the bot |
| Session logged out | Stop the bot, delete the `auth` folder, and start again to scan a new QR code |
| Commands in groups are ignored | Check `dm-only` in `settings.ini` and make sure the sender is the configured owner |
| Sticker conversion fails | Use a valid image or video file. Video stickers are trimmed to the first 6 seconds |
| Log output is too quiet | Check `log-level` in `settings.ini` or run `.log all` as the owner |

## Contributing

1. Fork the repository.
2. Create a new branch for your change.
3. Keep your code consistent with the existing style.
4. Run the verification steps before opening a pull request.
5. Open a pull request with a short description of the change.

## Credits

Built with Node.js, Baileys, sharp, ffmpeg-static, chokidar, and qrcode-terminal.

## License

ISC. See the [LICENSE](LICENSE) file for details.
