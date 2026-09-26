# bleep-mcp

MCP server for [Bleep](https://bleep.is). It exposes the Mac app's existing local API as tools, so an agent can search and read your library without a second implementation of those methods.

Bleep has to be open. The app serves `http://localhost:6262`; this process only forwards tool calls to that API.

## Install

Add this to your MCP client config:

```json
{
  "mcpServers": {
    "bleep": {
      "command": "npx",
      "args": ["-y", "bleep-mcp"]
    }
  }
}
```

Requires Node.js 20 or newer. Set `BLEEP_BASE_URL` if the app is not on port 6262.

## Tools

| Tool | App method | What it does |
| --- | --- | --- |
| `search_items` | `GET /blocks/search` | Search titles, text, and URLs |
| `list_items` | `GET /blocks` | List items in a room, or at the root |
| `read_item` | `GET /blocks/:id` | Read one item, including rich text |
| `list_rooms` | `GET /rooms` | List rooms with breadcrumb paths |

All four tools are read-only.

## Development

```bash
npm install
npm test
npm start
```
