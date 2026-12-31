import { removeInvite } from "@/server/admin/invites"
import { requireAdmin } from "@/server/auth/session"
import { json, route } from "@/server/http/route"
import { requireObjectId } from "@/server/validation"

export const DELETE = route<RouteContext<"/api/admin/invites/[id]">>(async (_, { params }) => {
  await requireAdmin()
  await removeInvite(requireObjectId((await params).id))
  return json({ success: true })
})
