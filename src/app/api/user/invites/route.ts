import { listOwnInvites } from "@/server/admin/invites"
import { requireUser } from "@/server/auth/session"
import { json, route } from "@/server/http/route"
import { pageNumber } from "@/server/pagination"

export const GET = route(async (request) => {
  const user = await requireUser()
  return json(
    await listOwnInvites(user._id, pageNumber(new URL(request.url).searchParams.get("page"))),
  )
})
