import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { ROLE } from "@/lib/contracts"
import { dbConnect } from "@/server/db"
import { HttpError } from "@/server/http/errors"
import { SessionModel } from "@/server/models/session"
import { type User, UserModel } from "@/server/models/user"
import { generateToken, hashToken } from "./tokens"

const COOKIE = "lemon_session"
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const

export async function createSession(user: Pick<User, "_id" | "sessionVersion">) {
  const token = generateToken()
  const expiresAt = new Date(Date.now() + MAX_AGE_MS)
  await SessionModel.create({
    userId: user._id,
    version: user.sessionVersion ?? 0,
    tokenHash: hashToken(token),
    expiresAt,
  })
  const cookieStore = await cookies()
  cookieStore.set(COOKIE, token, { ...cookieOptions, expires: expiresAt })
}

export async function clearSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE)?.value
  if (token) {
    await dbConnect()
    await SessionModel.deleteOne({ tokenHash: hashToken(token) })
  }
  cookieStore.set(COOKIE, "", { ...cookieOptions, expires: new Date(0) })
}

// React's cache is request-scoped. Do not cache account data across requests.
export const getSessionUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  await dbConnect()
  const session = await SessionModel.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  })
    .select("userId version")
    .lean()
  if (!session) return null

  const user = await UserModel.findById(session.userId).lean()
  if (!user || user.role === ROLE.banned || (user.sessionVersion ?? 0) !== (session.version ?? 0))
    return null
  return user
})

export async function requireUser() {
  const user = await getSessionUser()
  if (!user) throw new HttpError(401, "Unauthorized.")
  return user
}

export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== ROLE.admin) throw new HttpError(403, "Forbidden.")
  return user
}

export async function pageUser(options: { admin?: boolean } = {}) {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  if (options.admin && user.role !== ROLE.admin) redirect("/dashboard")
  return user
}
