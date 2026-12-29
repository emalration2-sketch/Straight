// The callables as the real server runs them: login tokens are verified (the functions emulator skips
// that, and with it whatever the library does on the way). Started by all.mjs inside the emulators.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const index = new URL("../../functions/src/index.js", import.meta.url), port = Number(process.argv[2]);
for (const k of ["FUNCTIONS_EMULATOR", "FIREBASE_DEBUG_MODE", "FIREBASE_DEBUG_FEATURES"]) delete process.env[k];
const express = createRequire(fileURLToPath(index))("express");
const fns = await import(index), app = express();
app.use(express.json({ verify: (req, _res, raw) => { req.rawBody = raw; } }));
for (const name of ["gameStart", "gameFinish", "missionClaim", "nickChange", "nickSanction", "shop", "admin"]) app.all(`/${name}`, fns[name]);
app.listen(port, "127.0.0.1", () => console.log("ready"));
