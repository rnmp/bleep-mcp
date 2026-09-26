#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createBleepApi } from "./lib/api.mjs";
import { createBleepServer } from "./lib/server.mjs";

const api = createBleepApi();
console.error(`Bleep MCP server reading ${api.baseUrl}`);
serveStdio(() => createBleepServer(api));
