import { appOrigin } from "@/server/http/origin"
import { json, route } from "@/server/http/route"
import { upload } from "@/server/media/upload"

export const POST = route(async (request) => {
  const origin = appOrigin()
  const media = await upload(request)
  const id = media._id.toString()
  const url = `${origin}/file/${id}`

  if (new URL(request.url).searchParams.get("format") === "text") {
    return new Response(url, {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    })
  }
  return json({ id, url, visibility: media.visibility, name: media.originalName, size: media.size })
})
