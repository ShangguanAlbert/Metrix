export function buildDevProcessSpecs() {
  return [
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
  ];
}
