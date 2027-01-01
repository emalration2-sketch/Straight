// The few database operations the functions need (tests use tests/memoryStore.js instead).
// expireAt travels as milliseconds and is stored as a Timestamp, which TTL policies require.
import { FieldPath, Timestamp } from "firebase-admin/firestore";

const read = (d) => (d.expireAt instanceof Timestamp ? { ...d, expireAt: d.expireAt.toMillis() } : d);
/** Stands for the document's own name in rows(). */
export const ID = "__name__";
const field = (f) => (f === ID ? FieldPath.documentId() : f);
const write = (d) => (typeof d.expireAt === "number" ? { ...d, expireAt: Timestamp.fromMillis(d.expireAt) } : d);

export function firestoreStore(db) {
  const narrowed = (col, where) => where.reduce((q, [f, op, value]) => q.where(field(f), op, value), db.collection(col));
  return {
    /** One document, outside a transaction. */
    read: async (path) => {
      const s = await db.doc(path).get();
      return s.exists ? read(s.data()) : null;
    },
    find: async (col, field, value) => (await db.collection(col).where(field, "==", value).limit(1).get()).docs.map((d) => read(d.data())),
    /** Reads first, then writes. */
    tx: (fn) => db.runTransaction((tr) => fn({
      get: async (path) => {
        const s = await tr.get(db.doc(path));
        return s.exists ? read(s.data()) : null;
      },
      set: (path, data) => { tr.set(db.doc(path), write(data)); },
      del: (path) => { tr.delete(db.doc(path)); },
      /** Only these fields: whatever else the document has stays. */
      add: (path, data) => { tr.set(db.doc(path), write(data), { merge: true }); },
    })),
    /** Documents with field >= min (and < max), in order; `after` = the previous page's last { value, id }. */
    list: async (col, q) => {
      let query = db.collection(col).where(q.field, ">=", q.min).orderBy(q.field).orderBy(FieldPath.documentId());
      if (q.max !== undefined) query = query.where(q.field, "<", q.max);
      if (q.after) query = query.startAfter(q.after.value, q.after.id);
      const s = await query.limit(q.limit).get();
      return s.docs.map((d) => ({ id: d.id, data: read(d.data()) }));
    },
    // For the admin site (admin/). where: [[field, "==", value], …], times as Date.
    /** In the order of a field (desc: the largest first); `after` = the last row's { value, id }. */
    rows: async (col, { where = [], order, desc = false, limit, after }) => {
      const way = desc ? "desc" : "asc";
      let query = narrowed(col, where);
      if (order) query = query.orderBy(order, way).orderBy(FieldPath.documentId(), way);
      if (after) query = query.startAfter(after.value, after.id);
      return (await query.limit(limit).get()).docs.map((d) => ({ id: d.id, data: read(d.data()) }));
    },
    /** How many there are, without reading them. */
    count: async (col, where = []) => (await narrowed(col, where).count().get()).data().count,
    /** Several documents in one go; null for what isn't there. */
    many: async (paths) => (paths.length ? (await db.getAll(...paths.map((p) => db.doc(p)))).map((s) => (s.exists ? read(s.data()) : null)) : []),
  };
}
