// What is switched off (config/app): who reads and writes it, and that the server follows (functions/src/switches.js).
import { call, DB, del, is, list, owner, read, set, signIn, write } from "./client.mjs";

export async function main() {
  const [cat, op] = await Promise.all(["switchcat", "switchop"].map(signIn)), now = new Date();
  await write(owner, set("devAccounts/switchop@example.com", { role: "dev" }));
  const app = { off: { shop: true }, min: { ios: 2, android: 0, web: 0 }, at: now };
  const log = (id, over = {}) => ({ update: set(`appLog/${id}`, { by: op.uid, off: app.off, min: app.min, why: "draw", ...over }).update, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] });

  is([await write(cat, set("config/app", app)), await write(cat, log("a", { by: cat.uid }))], [false, false], "not by a player");
  is(await write(op, set("config/app", app), log("a")), true, "by the operator, with a line in the log");
  is([await write(op, log("b", { by: cat.uid })), await write(op, set("appLog/c", { by: op.uid, at: new Date(0) })), await write(op, del("appLog/a")), await write(op, log("a", { why: "" }))], [false, false, false, false], "the log can't be bent");
  is([(await read(op, "appLog/a")).why, await read(cat, "appLog/a")], ["draw", 403], "and only operators read it");

  // Guests aren't signed in: they read config/app and nothing else there.
  await write(owner, set("config/notice", { text: "x" }));
  const guest = async (path) => (await fetch(`${DB}/${path}`)).status;
  is([await guest("config/app"), await guest("config/notice"), await guest("config"), (await read(cat, "config/app")).off], [200, 403, 403, { shop: true }], "reading");

  // The server looks again after half a minute at most; until then it may still know the old list.
  const why = async () => (await call(cat, "shop", { act: "bundle", id: "x", price: 1 })).error;
  for (let i = 0; i < 40 && (await why()) !== "resting"; i++) await new Promise((r) => setTimeout(r, 1000));
  const wallet = { coins: 1000, paid: 0, lots: [], items: [], membershipUntil: 0, attendDay: 0, streak: 0 };
  await write(owner, set(`wallets/${cat.uid}`, wallet));
  is([(await call(cat, "shop", { act: "draw", free: false })).error, (await read(cat, `wallets/${cat.uid}`)).coins], ["resting", 1000], "the shop rests");
  is((await call(cat, "missionClaim", { period: "day", slot: 0 })).error, "not_done", "the rest goes on");

  const line = (over) => ({ msg: "m", src: "", line: 0, screen: "start", ua: "ua", uid: cat.uid, nick: "n", at: now, ...over });
  is([await write(cat, set("errorLogs/1", line())), await write(cat, set("errorLogs/2", line({ app: "ios 3" }))), await write(cat, set("errorLogs/3", line({ app: "x".repeat(21) })))], [true, true, false], "errors carry the version");
  await write(owner, del("config/app"));
}
