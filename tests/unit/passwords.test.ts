import assert from "node:assert/strict"
import test from "node:test"
import bcrypt from "bcryptjs"
import { canUpgradePassword, hashPassword, verifyPassword } from "@/server/auth/passwords"
import { generateInviteCode, generateToken, hashToken } from "@/server/auth/tokens"

test("new passwords use Argon2id and check the complete value", async () => {
  const password = `${"a".repeat(80)}1`
  const encoded = await hashPassword(password)
  assert.ok(encoded.startsWith("$argon2id$"))
  assert.equal(await verifyPassword(password, encoded), true)
  assert.equal(await verifyPassword(`${password}2`, encoded), false)
  assert.equal(canUpgradePassword(password, encoded), false)
})

test("bcrypt accounts stay usable, and automatic upgrades exclude truncated passwords", async () => {
  const password = "previous-value1"
  const old = await bcrypt.hash(password, 4)
  assert.equal(await verifyPassword(password, old), true)
  assert.equal(canUpgradePassword(password, old), true)
  assert.equal(canUpgradePassword("🌼".repeat(24), old), false)
})

test("upload keys, session tokens and invitations use distinct formats", () => {
  assert.match(generateInviteCode(), /^LEMON-[0-9A-F]{24}$/)
  assert.match(generateToken(24), /^[0-9a-f]{48}$/)
  const token = generateToken()
  assert.match(token, /^[0-9a-f]{64}$/)
  assert.notEqual(hashToken(token), token)
  assert.equal(hashToken(token), hashToken(token))
})
