import assert from "node:assert/strict";
import { test } from "node:test";
import { createBleepApi, DEFAULT_BASE_URL } from "../lib/api.mjs";

function mockFetch(handler) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return handler(url);
  };
  return { calls, fetchImpl };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
    async text() {
      return typeof body === "string" ? body : JSON.stringify(body);
    },
  };
}

test("calls the app's existing routes", async () => {
  const { calls, fetchImpl } = mockFetch(async () => jsonResponse({ ok: true }));
  const api = createBleepApi({ fetch: fetchImpl });

  await api.searchItems("a b&c");
  await api.listItems();
  await api.listItems("room id");
  await api.listItems("");
  await api.readItem("item/1");
  await api.listRooms();

  assert.deepEqual(calls, [
    `${DEFAULT_BASE_URL}/blocks/search?q=a%20b%26c`,
    `${DEFAULT_BASE_URL}/blocks?parentId=root`,
    `${DEFAULT_BASE_URL}/blocks?parentId=room%20id`,
    `${DEFAULT_BASE_URL}/blocks?parentId=root`,
    `${DEFAULT_BASE_URL}/blocks/item%2F1`,
    `${DEFAULT_BASE_URL}/rooms`,
  ]);
});

test("uses BLEEP_BASE_URL when no base URL is passed", async () => {
  const previous = process.env.BLEEP_BASE_URL;
  process.env.BLEEP_BASE_URL = "http://127.0.0.1:9999/";
  try {
    const { calls, fetchImpl } = mockFetch(async () => jsonResponse([]));
    const api = createBleepApi({ fetch: fetchImpl });
    await api.listRooms();
    assert.equal(calls[0], "http://127.0.0.1:9999/rooms");
  } finally {
    if (previous === undefined) delete process.env.BLEEP_BASE_URL;
    else process.env.BLEEP_BASE_URL = previous;
  }
});

test("reports HTTP errors from the app", async () => {
  const api = createBleepApi({
    fetch: async () => jsonResponse("missing", 404),
  });
  await assert.rejects(api.readItem("nope"), /404: missing/);
});

test("reports when the app is not reachable", async () => {
  const api = createBleepApi({
    fetch: async () => {
      throw new Error("connect ECONNREFUSED");
    },
  });
  await assert.rejects(api.listRooms(), /Could not reach Bleep at http:\/\/localhost:6262/);
});
