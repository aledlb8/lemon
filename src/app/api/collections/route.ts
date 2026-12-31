import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { createCollection, listCollections } from "@/server/media/collections"
import { createCollectionSchema } from "@/server/media/library-input"

export const GET = route(async () => {
  const user = await requireUser()
  return json({ collections: await listCollections(user._id) })
})

export const POST = route(async (request) => {
  const user = await requireUser()
  await enforceLimit("editCollection", user._id.toString())
  const input = await readJson(request, createCollectionSchema)
  return json({ collection: await createCollection(user._id, input) }, { status: 201 })
})
