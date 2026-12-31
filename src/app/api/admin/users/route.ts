import { listUsers } from "@/server/admin/users"
import { requireAdmin } from "@/server/auth/session"
import { json, route } from "@/server/http/route"
import { pageNumber } from "@/server/pagination"

export const GET = route(async (request) => {
  await requireAdmin()
  return json(await listUsers(pageNumber(new URL(request.url).searchParams.get("page"))))
})
