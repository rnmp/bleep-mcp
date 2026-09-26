#!/usr/bin/env node

const message = `bleep-mcp is deprecated and no longer starts a server.

The Bleep app exposes MCP itself while it is open. Remove this package from your client config and connect directly:

{
  "mcpServers": {
    "bleep": {
      "url": "http://127.0.0.1:6262/mcp"
    }
  }
}
`;

console.error(message);
process.exit(1);
