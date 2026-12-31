import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { HttpError } from "@/server/http/errors"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { canManageMedia, hasPublicSource } from "@/server/media/access"
import { findMedia } from "@/server/media/queries"
import { deleteBlob } from "@/server/media/storage"
import { CollectionModel } from "@/server/models/collection"
import { MediaModel } from "@/server/models/media"
import { mediaChangeSchema, requireObjectId } from "@/server/validation"

type Context = RouteContext<"/api/media/[id]">

async function manageableMedia(context: Context, policy: "deleteMedia" | "updateMedia") {
  const id = requireObjectId((await context.params).id)
  const user = await requireUser()
  await enforceLimit(policy, user._id.toString())
  const media = await findMedia(id)
  if (!media) throw new HttpError(404, "Not found.")
  if (!canManageMedia(user, media.userId)) throw new HttpError(403, "Forbidden.")
  return media
}

export const PATCH = route<Context>(async (request, context) => {
  const media = await manageableMedia(context, "updateMedia")
  const { visibility } = await readJson(request, mediaChangeSchema)
  if (visibility === "private" && hasPublicSource(media)) {
    throw new HttpError(
      409,
      "An administrator must finish migrating this file before it can be private.",
    )
  }
  const result = await MediaModel.updateOne(
    { _id: media._id, visibility: media.visibility },
    { $set: { visibility } },
  )
  if (!result.matchedCount) throw new HttpError(409, "File changed. Please refresh.")
  return json({ ok: true, visibility })
})

export const DELETE = route<Context>(async (_, context) => {
  const media = await manageableMedia(context, "deleteMedia")
  try {
    await deleteBlob(media)
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(502, "Unable to delete the stored file.")
  }
  const deleted = await MediaModel.deleteOne({ _id: media._id, blobUrl: media.blobUrl })
  if (!deleted.deletedCount) throw new HttpError(409, "File changed. Please refresh.")
  await CollectionModel.updateMany(
    { userId: media.userId, mediaIds: media._id },
    { $pull: { mediaIds: media._id } },
  )
  return json({ ok: true })
})
