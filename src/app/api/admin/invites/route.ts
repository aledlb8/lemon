import { createInvite, listInvites } from "@/server/admin/invites"
import { requireAdmin } from "@/server/auth/session"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { pageNumber } from "@/server/pagination"

export const GET = route(async (request) => {
  await requireAdmin()
  return json(await listInvites(pageNumber(new URL(request.url).searchParams.get("page"))))
})

export const POST = route(async () => {
  const admin = await requireAdmin()
  await enforceLimit("createInvite", admin._id.toString())
  return json({ invite: await createInvite(admin._id) })
})
