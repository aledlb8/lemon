import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { changeCollection, deleteCollection } from "@/server/media/collections"
import { changeCollectionSchema } from "@/server/media/library-input"
import { requireObjectId } from "@/server/validation"

type Context = RouteContext<"/api/collections/[id]">

async function collectionOwner({ params }: Context) {
  const user = await requireUser()
  const id = requireObjectId((await params).id)
  await enforceLimit("editCollection", user._id.toString())
  return { userId: user._id, id }
}

export const PATCH = route<Context>(async (request, context) => {
  const { userId, id } = await collectionOwner(context)
  const input = await readJson(request, changeCollectionSchema)
  return json({ collection: await changeCollection(userId, id, input) })
})

export const DELETE = route<Context>(async (_, context) => {
  const { userId, id } = await collectionOwner(context)
  await deleteCollection(userId, id)
  return json({ ok: true })
})
