import { changeUsername } from "@/server/auth/accounts"
import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { usernameChangeSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const user = await requireUser()
  await enforceLimit("changeUsername", user._id.toString())
  const { username } = await readJson(request, usernameChangeSchema)
  await changeUsername(user, username)
  return json({ ok: true, username })
})
