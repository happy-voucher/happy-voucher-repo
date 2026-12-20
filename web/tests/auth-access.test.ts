import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdministrator } from "../src/lib/firebase/config.ts";

test("panel requires the verified owner account independently of data source", () => {
  const owner = {
    email: "krystek7313@gmail.com",
    emailVerified: true,
    isAnonymous: false,
  };
  assert.equal(isAdministrator(owner), true);
  assert.equal(isAdministrator(null), false);
  assert.equal(isAdministrator({ ...owner, emailVerified: false }), false);
  assert.equal(isAdministrator({ ...owner, isAnonymous: true }), false);
  assert.equal(
    isAdministrator({ ...owner, email: "visitor@example.com" }),
    false,
  );
});
