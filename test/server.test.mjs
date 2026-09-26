import assert from "node:assert/strict";
import { test } from "node:test";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { createBleepServer } from "../lib/server.mjs";

function fakeApi(overrides = {}) {
  const calls = [];
  return {
    baseUrl: "http://localhost:6262",
    calls,
    async searchItems(q) {
      calls.push(["searchItems", q]);
      return [{ id: "1", title: "Hello" }];
    },
    async listItems(parentId = "root") {
      const id = parentId || "root";
      calls.push(["listItems", id]);
      return [{ id: "2", parentId: id }];
    },
    async readItem(id) {
      calls.push(["readItem", id]);
      return { id, text: "body" };
    },
    async listRooms() {
      calls.push(["listRooms"]);
      return [{ id: "room", path: "Inbox" }];
    },
    ...overrides,
  };
}

async function withClient(api, fn) {
  const handler = createMcpHandler(() => createBleepServer(api));
  const transport = new StreamableHTTPClientTransport(new URL("http://test.local/mcp"), {
    fetch: (url, init) => handler.fetch(new Request(url, init)),
  });
  const client = new Client({ name: "test-harness", version: "1.0.0" }, { versionNegotiation: { mode: "auto" } });
  await client.connect(transport);
  try {
    await fn(client);
  } finally {
    await client.close();
    await handler.close();
  }
}

test("exposes the app methods as read-only tools", async () => {
  const api = fakeApi();
  await withClient(api, async (client) => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));

    assert.deepEqual(Object.keys(byName).sort(), ["list_items", "list_rooms", "read_item", "search_items"]);
    for (const tool of tools) {
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
    }

    const search = await client.callTool({ name: "search_items", arguments: { q: "hello" } });
    assert.equal(search.isError, undefined);
    assert.deepEqual(search.structuredContent, { result: [{ id: "1", title: "Hello" }] });
    assert.match(search.content[0].text, /Hello/);

    const listed = await client.callTool({ name: "list_items", arguments: {} });
    assert.deepEqual(listed.structuredContent, { result: [{ id: "2", parentId: "root" }] });

    const room = await client.callTool({ name: "list_items", arguments: { parentId: "room-1" } });
    assert.deepEqual(room.structuredContent.result[0].parentId, "room-1");

    const item = await client.callTool({ name: "read_item", arguments: { id: "item-1" } });
    assert.deepEqual(item.structuredContent, { result: { id: "item-1", text: "body" } });

    const rooms = await client.callTool({ name: "list_rooms", arguments: {} });
    assert.deepEqual(rooms.structuredContent, { result: [{ id: "room", path: "Inbox" }] });

    assert.deepEqual(api.calls, [
      ["searchItems", "hello"],
      ["listItems", "root"],
      ["listItems", "room-1"],
      ["readItem", "item-1"],
      ["listRooms"],
    ]);
  });
});

test("returns an error result when the app method fails", async () => {
  const api = fakeApi({
    async searchItems() {
      throw new Error("Could not reach Bleep at http://localhost:6262. Is the app open?");
    },
  });

  await withClient(api, async (client) => {
    const result = await client.callTool({ name: "search_items", arguments: { q: "hello" } });
    assert.equal(result.isError, true);
    assert.match(result.content[0].text, /Is the app open/);
  });
});

test("rejects an empty search before calling the app", async () => {
  const api = fakeApi();
  await withClient(api, async (client) => {
    const result = await client.callTool({ name: "search_items", arguments: { q: "" } });
    assert.equal(result.isError, true);
    assert.deepEqual(api.calls, []);
  });
});
