import { requireUser } from "@/server/auth/session"
import { json, route } from "@/server/http/route"
import { listMedia } from "@/server/media/queries"
import { pageNumber, pageSize } from "@/server/pagination"

export const GET = route(async (request) => {
  const user = await requireUser()
  const params = new URL(request.url).searchParams
  return json(
    await listMedia(
      { userId: user._id },
      pageNumber(params.get("page")),
      pageSize(params.get("limit"), 50),
    ),
  )
})
