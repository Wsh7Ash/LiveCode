# LiveCode

Collaborative code editor with real-time synchronization and remote cursor tracking.

## Features

- **Real-time collaboration** - Multiple users edit the same document simultaneously
- **Remote cursors** - See where other users are typing
- **Document isolation** - Work on different documents by ID
- **VS Code-like theme** - Dark mode editor interface
- **Conflict-free editing** - Server-authoritative updates

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or run with auto-reload for development
npm run dev
```

Then open `http://localhost:3002` in your browser.

## How to Use

1. Enter your name and optional document ID
2. Click "Start Coding"
3. Share the document ID with others to collaborate
4. Watch cursors move in real-time as others edit!

## Architecture

- **Server**: Node.js + WebSocket with document state management
- **Client**: Textarea with cursor overlay visualization
- **Sync**: Operational transformation inspired updates

## WebSocket Messages

| Type | Description |
|------|-------------|
| `join` | Join a document |
| `codeChange` | Code content update |
| `cursorMove` | Cursor position update |
| `userJoined/userLeft` | User presence |

## License

MIT
