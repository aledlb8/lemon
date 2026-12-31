import { accountInfo, registerAccount } from "@/server/auth/accounts"
import { createSession } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { clientIp, enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { registerSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const data = await readJson(request, registerSchema)
  await enforceLimit("register", clientIp(request))
  const { user, uploadKey } = await registerAccount(data)
  await createSession(user)
  return json({ user: accountInfo(user), uploadKey })
})
