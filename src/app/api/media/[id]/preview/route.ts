import { route } from "@/server/http/route"
import { deliver } from "@/server/media/delivery"

export const GET = route<RouteContext<"/api/media/[id]/preview">>(async (request, { params }) => {
  return deliver(request, (await params).id, "preview")
})
