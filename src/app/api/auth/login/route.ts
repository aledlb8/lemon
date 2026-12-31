import { accountInfo, authenticate } from "@/server/auth/accounts"
import { createSession } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { clientIp, enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { loginSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const { identifier, password } = await readJson(request, loginSchema)
  const ip = clientIp(request)
  await enforceLimit("loginIp", ip)
  await enforceLimit("login", ip, identifier)
  const user = await authenticate(identifier, password)
  await createSession(user)
  return json({ user: accountInfo(user) })
})
