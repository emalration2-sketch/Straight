import { test } from "node:test";
import assert from "node:assert/strict";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { deps } from "../src/deps.js";

test("deps: ready even when firebase-functions made its own app first", () => {
  // What the library does while it checks a real login token. The emulator skips that check.
  process.env.GCLOUD_PROJECT = "demo-straight";
  initializeApp({ projectId: "demo-straight", credential: applicationDefault() }, "__FIREBASE_FUNCTIONS_SDK__");
  assert.equal(typeof deps().store, "object");
});
