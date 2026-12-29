// What run.mjs runs inside the emulators.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { callTo, done, fail, PORTS } from "./client.mjs";

const only = (process.env.PAY_PARTS ?? "").split(" ").filter(Boolean);
const run = async (part) => { if (only.length && !only.includes(part)) return; try { await (await import(`./${part}.test.mjs`)).main(); } catch (e) { fail(e); } };
await run("pay");
// Judging and nicknames are live: checked the way the real server runs them.
const servers = [];
async function serve(port, env) {
  const server = spawn(process.execPath, [fileURLToPath(new URL("./serve.mjs", import.meta.url)), String(port)], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, ...env } });
  servers.push(server);
  await new Promise((ready, gone) => { server.stdout.once("data", ready); server.once("exit", () => gone(new Error("serve.mjs stopped"))); });
}
try {
  await Promise.all([serve(PORTS.real, { HQ_ORIGINS: "https://hq.example" }), serve(PORTS.strict, { HQ_ORIGINS: "https://hq.example, https://hq2.example", APP_CHECK: "on" })]);
  callTo(`http://127.0.0.1:${PORTS.real}`);
  await run("game");
  await run("nick");
  await run("shop");
  await run("admin");
  await run("hq");
  await run("switches");   // last: it turns the shop off, and servers remember that for half a minute
} catch (e) { fail(e); }
for (const server of servers) server.kill();
done();
