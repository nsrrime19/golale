import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199, strictPort: true },
  clearScreen: false,
});
await server.listen();
process.env.TEST_BASE_URL = "http://127.0.0.1:5199";
try {
  await import("../tests/browser.mjs");
} finally {
  await server.close();
}
