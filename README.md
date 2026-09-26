# bleep-mcp

**Deprecated.** This package no longer starts an MCP server.

The Bleep Mac app exposes MCP itself while it is open. Remove `bleep-mcp` from your client config and connect directly:

```json
{
  "mcpServers": {
    "bleep": {
      "url": "http://127.0.0.1:6262/mcp"
    }
  }
}
```

Running `npx bleep-mcp` prints this notice and exits.
