// What run.mjs runs inside the emulators.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { callTo, done, fail, PORTS } from "./client.mjs";

const run = async (part) => { try { await (await import(part)).main(); } catch (e) { fail(e); } };
await run("./pay.test.mjs");
// Judging and nicknames are live: checked the way the real server runs them.
const real = spawn(process.execPath, [fileURLToPath(new URL("./serve.mjs", import.meta.url)), String(PORTS.real)], { stdio: ["ignore", "pipe", "inherit"] });
try {
  await new Promise((ready, gone) => { real.stdout.once("data", ready); real.once("exit", () => gone(new Error("serve.mjs stopped"))); });
  callTo(`http://127.0.0.1:${PORTS.real}`);
  await run("./game.test.mjs");
  await run("./nick.test.mjs");
  await run("./shop.test.mjs");
  await run("./switches.test.mjs");   // last: it turns the shop off, and servers remember that for half a minute
} catch (e) { fail(e); }
real.kill();
done();
