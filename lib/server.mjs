import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const outputSchema = z.object({
  result: z.json(),
});

/**
 * Expose the Bleep app's existing API methods as MCP tools.
 * Tool handlers do not talk to HTTP themselves; they call `api`.
 *
 * @param {ReturnType<import("./api.mjs").createBleepApi>} api
 */
export function createBleepServer(api) {
  const server = new McpServer(
    { name: "bleep", version: "1.1.0", title: "Bleep" },
    {
      instructions:
        "Read notes, links, and images stored in the Bleep app on this Mac. " +
        `Bleep must be open; these tools call its local server at ${api.baseUrl}. ` +
        "Use list_rooms to see folders, list_items to browse a room (omit parentId for the top level), " +
        "read_item for an item's full content, and search_items to find text across the library. " +
        "Every tool is read-only.",
    },
  );

  expose(server, "search_items", {
    title: "Search items",
    description: "Search items by keyword across titles, text, and URLs",
    inputSchema: z.object({
      q: z.string().min(1).describe("Search query"),
    }),
  }, ({ q }) => api.searchItems(q));

  expose(server, "list_items", {
    title: "List items",
    description: "List items in a room (or root level)",
    inputSchema: z.object({
      parentId: z.string().optional().describe("Room UUID, or 'root' for top-level items. Defaults to root."),
    }),
  }, ({ parentId }) => api.listItems(parentId));

  expose(server, "read_item", {
    title: "Read item",
    description: "Read a single item's full content including rich text",
    inputSchema: z.object({
      id: z.string().min(1).describe("Item UUID"),
    }),
  }, ({ id }) => api.readItem(id));

  expose(server, "list_rooms", {
    title: "List rooms",
    description: "List all rooms (folders) with breadcrumb paths",
  }, () => api.listRooms());

  return server;
}

function expose(server, name, config, call) {
  server.registerTool(name, { ...config, annotations: readOnly, outputSchema }, async (args) => {
    try {
      const result = await call(args ?? {});
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: { result },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { content: [{ type: "text", text: message }], isError: true };
    }
  });
}
