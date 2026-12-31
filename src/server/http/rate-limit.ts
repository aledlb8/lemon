import { createHash } from "node:crypto"
import { isIP } from "node:net"
import { dbConnect } from "@/server/db"
import { RateLimitModel } from "@/server/models/rate-limit"
import { HttpError, isDuplicateKey } from "./errors"

const MINUTE = 60_000

const policies = {
  login: { limit: 8, windowMs: 5 * MINUTE },
  loginIp: { limit: 40, windowMs: 5 * MINUTE },
  register: { limit: 5, windowMs: 60 * MINUTE },
  changePassword: { limit: 5, windowMs: 15 * MINUTE },
  changeUsername: { limit: 5, windowMs: 15 * MINUTE },
  rotateKey: { limit: 5, windowMs: 15 * MINUTE },
  sharex: { limit: 3, windowMs: 15 * MINUTE },
  uploadIp: { limit: 15, windowMs: MINUTE },
  uploadUser: { limit: 20, windowMs: MINUTE },
  organizeMedia: { limit: 90, windowMs: MINUTE },
  editCollection: { limit: 60, windowMs: MINUTE },
  updateMedia: { limit: 30, windowMs: MINUTE },
  deleteMedia: { limit: 20, windowMs: MINUTE },
  createInvite: { limit: 10, windowMs: 60 * MINUTE },
  gift: { limit: 30, windowMs: 60 * MINUTE },
  wave: { limit: 3, windowMs: 60 * MINUTE },
} as const

export function clientIp(request: Request) {
  const header =
    process.env.TRUSTED_IP_HEADER || (process.env.VERCEL ? "x-forwarded-for" : undefined)
  const value = header && request.headers.get(header)?.split(",")[0]?.trim()
  return value && isIP(value) ? value : "shared"
}

// MongoDB keeps limits consistent across processes. A fresh key per window
// avoids waiting for the asynchronous TTL monitor before resetting a counter.
export async function enforceLimit(policy: keyof typeof policies, ...identity: string[]) {
  const { limit, windowMs } = policies[policy]
  const resetAt = (Math.floor(Date.now() / windowMs) + 1) * windowMs
  const key = createHash("sha256")
    .update(JSON.stringify([policy, resetAt, ...identity]))
    .digest("hex")
  await dbConnect()
  const increment = (upsert: boolean) =>
    RateLimitModel.findOneAndUpdate(
      { _id: key },
      { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date(resetAt) } },
      { upsert, returnDocument: "after" },
    )
      .lean()
      .exec()

  const result = await increment(true).catch((error: unknown) => {
    if (!isDuplicateKey(error)) throw error
    return increment(false)
  })
  if (!result || result.hits > limit) {
    throw new HttpError(429, "Too many requests. Try again later.", {
      "retry-after": String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))),
    })
  }
}
