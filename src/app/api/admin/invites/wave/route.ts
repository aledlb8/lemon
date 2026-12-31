import { sendInviteWave } from "@/server/admin/invites"
import { requireAdmin } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { waveSchema } from "@/server/validation"

export const POST = route(async (request) => {
  const admin = await requireAdmin()
  const { count } = await readJson(request, waveSchema)
  await enforceLimit("wave", admin._id.toString())
  return json(await sendInviteWave(admin._id, count))
})
