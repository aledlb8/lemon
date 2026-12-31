import { giftInvites } from "@/server/admin/invites"
import { requireAdmin } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { giftSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const admin = await requireAdmin()
  const { username, count } = await readJson(request, giftSchema)
  await enforceLimit("gift", admin._id.toString())
  return json(await giftInvites(admin._id, username, count))
})
