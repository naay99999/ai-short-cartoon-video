import { join } from "node:path";
import { createApp } from "./app";
import { HOST, PORT, ROOT } from "./config";

const startMode = process.argv.includes("--static");
createApp({ root: ROOT, watch: true, staticDir: startMode ? join(ROOT, "app/web/dist") : undefined }).listen({
  hostname: HOST,
  port: PORT,
});
console.log(`gallery server: http://${HOST}:${PORT}${startMode ? " (serving app/web/dist)" : ""}`);
