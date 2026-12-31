import { setBan } from "@/server/admin/users"
import { requireAdmin } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { json, route } from "@/server/http/route"
import { banSchema, requireObjectId } from "@/server/validation"

export const POST = route<RouteContext<"/api/admin/users/[userId]/ban">>(
  async (request, { params }) => {
    const admin = await requireAdmin()
    const userId = requireObjectId((await params).userId)
    const { banned } = await readJson(request, banSchema)
    return json(await setBan(admin._id, userId, banned))
  },
)
