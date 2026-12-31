import { changePassword } from "@/server/auth/accounts"
import { createSession, requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { passwordChangeSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const user = await requireUser()
  await enforceLimit("changePassword", user._id.toString())
  const { currentPassword, nextPassword } = await readJson(request, passwordChangeSchema)
  const updated = await changePassword(user, currentPassword, nextPassword)
  await createSession(updated)
  return json({ ok: true })
})
