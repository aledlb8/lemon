import { hash, verify } from "@node-rs/argon2"
import bcrypt from "bcryptjs"

export function hashPassword(value: string) {
  return hash(value, {
    // The library defaults to Argon2id.
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  })
}

export function isLegacyHash(encoded: string) {
  return encoded.startsWith("$2")
}

export function verifyPassword(value: string, encoded: string) {
  if (isLegacyHash(encoded)) return bcrypt.compare(value, encoded)
  return verify(encoded, value)
}

export function canUpgradePassword(value: string, encoded: string) {
  // bcrypt only checked the first 72 bytes. Do not bind an unchecked suffix to a new hash.
  return isLegacyHash(encoded) && !bcrypt.truncates(value)
}
