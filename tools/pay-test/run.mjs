// End-to-end check of buying coins, of judging games and of firestore.rules, on local emulators only
// (demo project, 127.0.0.1, a fake Google). Needs Java 21, the firebase CLI and `npm install` in functions/.
//   node tools/pay-test/run.mjs                      everything
//   node tools/pay-test/run.mjs --slot=1 game nick   only these parts, on ports of their own: up to three at once
import { spawn, spawnSync } from "node:child_process";
import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeChain, packChain } from "./appleCert.mjs";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../..");
const args = process.argv.slice(2), slot = Number(args.find((a) => /^--slot=[0-2]$/.test(a))?.slice(7) ?? 0), parts = args.filter((a) => !a.startsWith("--"));
const PORTS = Object.fromEntries(Object.entries({ auth: 9319, functions: 5301, firestore: 8289, hub: 4611, logging: 4711, google: 8391, real: 5302, strict: 5303 }).map(([k, p]) => [k, p + slot * 10]));
const dir = mkdtempSync(join(tmpdir(), "straight-pay-"));
// The CLI keeps one file in the temporary folder for all emulators of a project, and three at once broke it: a folder
// for each slot. It stays, as the CLI starts too slowly without what it has compiled before.
const temp = join(tmpdir(), `straight-pay-slot${slot}`);
mkdirSync(temp, { recursive: true });
const fn = join(dir, "functions"), modules = join(fn, "node_modules");
try {
  cpSync(join(root, "functions/src"), join(fn, "src"), { recursive: true });
  writeFileSync(join(fn, "package.json"), JSON.stringify({ ...JSON.parse(readFileSync(join(root, "functions/package.json"), "utf8")), main: "src/emu.js" }));
  symlinkSync(join(root, "functions/node_modules"), modules, "junction");
  const chain = makeChain(Date.now());
  writeFileSync(join(fn, "src/emu.js"), `import { overrideDeps } from "./deps.js";
overrideDeps({ playApi: "http://127.0.0.1:${PORTS.google}/v3", playToken: async () => "tok", appleRoot: "${chain.rootSha256}" });
export * from "./index.js";
`);
  writeFileSync(join(fn, ".env"), "PAY_STORE=on\nPLAY_PACKAGE=com.example.straight\nAPPLE_BUNDLE_ID=com.example.straight.ios\n");
  writeFileSync(join(dir, "chain.json"), JSON.stringify(packChain(chain)));
  copyFileSync(join(root, process.env.RULES || "firestore.rules"), join(dir, "firestore.rules"));
  const at = (port) => ({ host: "127.0.0.1", port });
  writeFileSync(join(dir, "firebase.json"), JSON.stringify({
    functions: { source: "functions" }, firestore: { rules: "firestore.rules" },
    emulators: { auth: at(PORTS.auth), functions: at(PORTS.functions), firestore: at(PORTS.firestore), hub: at(PORTS.hub), logging: at(PORTS.logging), ui: { enabled: false }, singleProjectMode: true },
  }));
  const cmd = `node "${join(here, "all.mjs")}"`;
  const child = spawn(`firebase emulators:exec --only ${!parts.length || parts.includes("pay") ? "auth,functions,firestore" : "auth,firestore"} --project demo-straight --config "${join(dir, "firebase.json")}" "${cmd.replace(/"/g, '\\"')}"`, {
    cwd: dir, shell: true, stdio: "inherit", env: { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp, PAY_PORTS: JSON.stringify(PORTS), PAY_CHAIN: join(dir, "chain.json"), PAY_PARTS: parts.join(" ") },
  });
  const timer = setTimeout(() => {   // only what this script started
    console.log("timed out");
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"]); else child.kill("SIGTERM");
  }, 240000);
  process.exitCode = await new Promise((done) => child.on("close", (code) => done(code ?? 1)));
  clearTimeout(timer);
} finally {
  try { unlinkSync(modules); } catch { /* the link first, so the real node_modules is never followed */ }
  try { rmSync(dir, { recursive: true, force: true }); } catch { console.log("left behind:", dir); }
}
