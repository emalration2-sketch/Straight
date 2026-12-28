// What run.mjs runs inside the emulators.
import { done, fail } from "./client.mjs";
for (const part of ["./pay.test.mjs", "./game.test.mjs", "./nick.test.mjs"]) {
  try { await (await import(part)).main(); } catch (e) { fail(e); }
}
done();
