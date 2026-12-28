// Nicknames: the first name, changing it, and an operator's sanction (functions/src/nick.js, firestore.rules).
import { call, del, is, owner, read, set, signIn, write } from "./client.mjs";

export async function main() {
  const [cat, dog, op] = await Promise.all(["nickcat", "nickdog", "nickop"].map(signIn)), now = new Date();
  await write(owner, set("devAccounts/nickop@example.com", { role: "dev" }));
  const claim = (u, nick) => write(u, set(`nicknames/${nick}`, { uid: u.uid, nick, at: now }));
  const join = (u, nick) => write(u, set(`users/${u.uid}`, { progress: { straightNickname: nick }, createdAt: now }));
  const day = Math.floor((Date.now() + 32400000) / 86400000);

  // ---- the first name is the player's own doing, the next one the server's ----
  is([await claim(cat, "고양이"), await join(cat, "고양이")], [true, true], "first name");
  is(await write(cat, set(`wallets/${cat.uid}`, { coins: 2, items: [], membershipUntil: 0, attendDay: day, streak: 1 })), true, "wallet");
  is(await claim(cat, "두번째"), false, "a second name without the server");
  is([await claim(dog, "고양이"), await join(dog, "고양이")], [false, false], "someone else's name");
  is([await claim(dog, "강아지"), await join(dog, "강아지")], [true, true], "another player");
  is([await write(cat, del("nicknames/고양이")), await write(cat, del(`users/${cat.uid}`), del("nicknames/고양이"))], [false, false], "names don't come loose from the wallet");
  is(await call(cat, "nickChange", { nick: "새고양이", ticket: null }), { error: "coins" }, "not enough coins");
  await write(owner, set(`wallets/${cat.uid}`, { coins: 500, items: [], membershipUntil: 0, attendDay: day, streak: 1 }));
  is(await write(cat, set(`wallets/${cat.uid}`, { coins: 10, items: [], membershipUntil: 0, attendDay: day, streak: 1, lastBuy: "nick:1" })), false, "not paid by hand any more");
  is((await call(cat, "nickChange", { nick: "강아지", ticket: null })).error, "taken", "taken");
  const c = await call(cat, "nickChange", { nick: "새고양이", ticket: null });
  is([c.paid, c.wallet?.coins], ["coins", 10], "changed for 490 coins");
  is([(await read(cat, `users/${cat.uid}`)).progress.straightNickname, await read(cat, "nicknames/고양이")], ["새고양이", 404], "the old name is free");

  // ---- sanctions ----
  const about = { uid: dog.uid, nick: "강아지", severe: false, memo: "", report: null };
  is(await call(cat, "nickSanction", about), { error: "operator" }, "players can't");
  is(await write(op, set(`nickRecords/${dog.uid}`, { count: 0, free: true })), false, "nor operators by hand");
  is(await call(op, "nickSanction", about), { renamed: false, nth: 1, free: true, nick: "강아지" }, "a warning");
  const record = await read(dog, `nickRecords/${dog.uid}`), mark = (more) => write(dog, set(`nickRecords/${dog.uid}`, { ...record, last: { ...record.last, at: new Date(record.last.at) }, ...more }));
  is([await read(cat, `nickRecords/${dog.uid}`), await mark({ seen: 1, free: true, count: 0 }), await mark({ seen: 5 }), await mark({ seen: 1 })], [403, false, false, true], "the notice is read");
  is((await call(dog, "nickChange", { nick: "멍멍이", ticket: null })).paid, "free", "one free change");
  is([await claim(cat, "강아지"), (await call(cat, "nickChange", { nick: "강아지", ticket: null })).error], [false, "taken"], "nobody gets the sanctioned name");
  const two = await call(op, "nickSanction", { ...about, nick: "멍멍이" });
  is([two.renamed, two.nth, two.free, /^플레이어\d+$/.test(two.nick)], [true, 2, false, true], "a default name");
  is(await write(dog, set(`users/${dog.uid}`, { progress: { straightNickname: "멍멍이" }, createdAt: now })), false, "the old name can't be put back");
  is((await call(dog, "nickChange", { nick: "바둑이", ticket: null })).error, "coins", "paid from now on");
  is((await read(op, `users/${dog.uid}`)).progress.straightNickname, two.nick, "the default name stays");

  // ---- account deletion takes the name along ----
  is(await write(cat, del("nicknames/새고양이"), del(`wallets/${cat.uid}`), del(`users/${cat.uid}`)), true, "deleted together");
}
