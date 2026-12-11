import { existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

import { buildDevProcessSpecs } from "../../scripts/dev-runtime.mjs";

test("buildDevProcessSpecs includes the server, group chat AI worker, and Vite", () => {
  assert.deepEqual(buildDevProcessSpecs(), [
    {
      name: "server",
      entry: "server/index.js",
      waitForApiReady: true,
    },
    {
      name: "group-chat-ai-worker",
      entry: "server/workers/group-chat-ai-worker.js",
      waitForApiReady: false,
    },
    {
      name: "vite",
      entry: "node_modules/vite/bin/vite.js",
      waitForApiReady: false,
    },
  ]);
});

test("all dev entry points can run directly with Node without shell wrappers", () => {
  for (const { entry } of buildDevProcessSpecs()) {
    assert.match(entry, /\.js$/);
    assert.ok(existsSync(new URL(`../../${entry}`, import.meta.url)), entry);
  }
});
