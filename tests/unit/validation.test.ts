import assert from "node:assert/strict"
import test from "node:test"
import {
  giftSchema,
  isObjectId,
  loginSchema,
  mediaChangeSchema,
  passwordChangeSchema,
  registerSchema,
  settingsSchema,
  waveSchema,
} from "@/server/validation"

const registration = {
  email: "   Lemon@Example.org ",
  username: " New-User_1 ",
  password: "passphrase10",
  inviteCode: "  lemon-abcd  ",
}

test("account identifiers and both old and new invites normalize without trimming passwords", () => {
  assert.deepEqual(registerSchema.parse(registration), {
    email: "lemon@example.org",
    username: "new-user_1",
    password: "passphrase10",
    inviteCode: "LEMON-ABCD",
  })
  assert.deepEqual(loginSchema.parse({ identifier: " LEMON  ", password: " test " }), {
    identifier: "lemon",
    password: " test ",
  })
})

test("invalid and non-string credentials fail validation instead of throwing from string methods", () => {
  for (const input of [
    null,
    [],
    true,
    {},
    { identifier: 2, password: {} },
    { identifier: " ", password: "test" },
  ]) {
    assert.equal(loginSchema.safeParse(input).success, false)
  }
  for (const change of [
    { username: "a" },
    { username: "a.b" },
    { username: "x".repeat(21) },
    { email: "bad@example" },
    { email: "invalid@host..net" },
    { inviteCode: " " },
    { password: "onlyletters" },
    { password: "1234567890" },
    { password: "short1" },
    { password: "A1".repeat(65) },
    { password: ["a", "b"] },
  ]) {
    assert.equal(registerSchema.safeParse({ ...registration, ...change }).success, false)
  }
  assert.equal(
    passwordChangeSchema.safeParse({
      currentPassword: "passphrase10",
      nextPassword: "passphrase10",
    }).success,
    false,
  )
})

test("invite counts must be bounded integers", () => {
  assert.equal(giftSchema.parse({ username: "USER" }).count, 1)
  assert.equal(waveSchema.parse({ count: 5 }).count, 5)
  for (const count of [0, -1, 1.5, 11, "4", false, {}, null]) {
    assert.equal(giftSchema.safeParse({ username: "user", count }).success, false)
    assert.equal(waveSchema.safeParse({ count }).success, false)
  }
  assert.equal(waveSchema.safeParse({ count: 6 }).success, false)
  assert.equal(giftSchema.safeParse({ username: "user", count: 10 }).success, true)
})

test("visibility is required and restricted to two values", () => {
  for (const value of [undefined, null, false, "", "hidden", ["public"]]) {
    assert.equal(mediaChangeSchema.safeParse({ visibility: value }).success, false)
    assert.equal(settingsSchema.safeParse({ defaultVisibility: value }).success, false)
  }
  assert.equal(mediaChangeSchema.parse({ visibility: "private" }).visibility, "private")
})

test("Mongo IDs are validated before a query", () => {
  assert.equal(isObjectId("aBcD0123456789aBcD012345"), true)
  for (const id of ["", "x".repeat(24), "0".repeat(23), "0".repeat(25)])
    assert.equal(isObjectId(id), false)
})
