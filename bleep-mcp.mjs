#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE = "http://localhost:6262";

async function call(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body}`);
  }
  return await res.json();
}

const server = new McpServer({
  name: "bleep",
  version: "1.0.0",
});

server.registerTool("search_items", {
  description: "Search items by keyword across titles, text, and URLs",
  inputSchema: { q: z.string().describe("Search query") },
}, async ({ q }) => {
  const data = await call(`/blocks/search?q=${encodeURIComponent(q)}`);
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
});

server.registerTool("list_items", {
  description: "List items in a room (or root level)",
  inputSchema: { parentId: z.string().optional().describe("Room UUID, or 'root' for top-level items. Defaults to root.") },
}, async ({ parentId }) => {
  const id = parentId || "root";
  const data = await call(`/blocks?parentId=${encodeURIComponent(id)}`);
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
});

server.registerTool("read_item", {
  description: "Read a single item's full content including rich text",
  inputSchema: { id: z.string().describe("Item UUID") },
}, async ({ id }) => {
  const data = await call(`/blocks/${encodeURIComponent(id)}`);
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
});

server.registerTool("list_rooms", {
  description: "List all rooms (folders) with breadcrumb paths",
  inputSchema: {},
}, async () => {
  const data = await call("/rooms");
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);
