/** Local Bleep app API. The Mac app already serves these routes. */
export const DEFAULT_BASE_URL = "http://localhost:6262";

/**
 * @param {{ baseUrl?: string, fetch?: typeof fetch }} [options]
 */
export function createBleepApi(options = {}) {
  const baseUrl = (options.baseUrl || process.env.BLEEP_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const fetchImpl = options.fetch ?? globalThis.fetch;

  async function get(path) {
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not reach Bleep at ${baseUrl}. Is the app open? ${message}`);
    }

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`${response.status}: ${body}`);
    }

    return response.json();
  }

  return {
    baseUrl,

    /** Search items by keyword across titles, text, and URLs. */
    searchItems(q) {
      return get(`/blocks/search?q=${encodeURIComponent(q)}`);
    },

    /** List items in a room, or at the root when parentId is omitted. */
    listItems(parentId = "root") {
      const id = parentId || "root";
      return get(`/blocks?parentId=${encodeURIComponent(id)}`);
    },

    /** Read one item, including its rich text. */
    readItem(id) {
      return get(`/blocks/${encodeURIComponent(id)}`);
    },

    /** List every room with its breadcrumb path. */
    listRooms() {
      return get("/rooms");
    },
  };
}
