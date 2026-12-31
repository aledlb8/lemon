import { createHash, randomBytes } from "node:crypto"

export function generateToken(bytes = 32) {
  return randomBytes(bytes).toString("hex")
}

export function hashToken(value: string) {
  return createHash("sha256").update(value).digest("hex")
}

export function generateInviteCode() {
  return `LEMON-${generateToken(12).toUpperCase()}`
}
