// Letters of the game's mailbox that only their receivers get (campaigns/{id} with `personal`, users/{uid}/letters/{id}).
/** A receipt that gives nothing any more, and still can't be taken again (syncMailRewards in index.html). */
export const RECALLED = "notice:recalled";
/** Open from `from`, right away or later. w: work.js */
export function sendLetter(w, id, uids, letter, from, until) {
  w.set(`campaigns/${id}`, { cond: "login", personal: true, toCount: uids.length, start: new Date(from), end: new Date(until), keepUntil: new Date(until), createdAt: new Date(w.now), ...letter });
  for (const uid of uids) w.set(`users/${uid}/letters/${id}`, { at: new Date(from) });
}
