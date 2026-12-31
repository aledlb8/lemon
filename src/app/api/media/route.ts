import { libraryQuery } from "@/lib/library"
import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { listLibrary, organizeMedia } from "@/server/media/library"
import { organizeSchema } from "@/server/media/library-input"
import { mediaInfo } from "@/server/media/queries"
import { uploadFromSession } from "@/server/media/upload"
import { pageNumber, pageSize } from "@/server/pagination"

export const GET = route(async (request) => {
  const user = await requireUser()
  const params = new URL(request.url).searchParams
  return json(
    await listLibrary(
      user._id,
      libraryQuery(params),
      pageNumber(params.get("page")),
      pageSize(params.get("limit"), 50),
    ),
  )
})

export const POST = route(async (request) => {
  const user = await requireUser()
  const file = await uploadFromSession(request, user)
  return json({ media: mediaInfo(file) }, { status: 201 })
})

export const PATCH = route(async (request) => {
  const user = await requireUser()
  await enforceLimit("organizeMedia", user._id.toString())
  const input = await readJson(request, organizeSchema)
  await organizeMedia(user._id, input)
  return json({ ok: true })
})
