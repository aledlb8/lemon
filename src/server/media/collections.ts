import { Types } from "mongoose"
import { ROLE } from "@/lib/contracts"
import { COLLECTION_SIZE, type CollectionSummary } from "@/lib/library"
import { generateToken } from "@/server/auth/tokens"
import { dbConnect } from "@/server/db"
import { HttpError } from "@/server/http/errors"
import { type Collection, CollectionModel } from "@/server/models/collection"
import { MediaModel } from "@/server/models/media"
import { UserModel } from "@/server/models/user"
import { isObjectId } from "@/server/validation"
import type { CollectionChange, CollectionInput } from "./library-input"
import { listMedia } from "./queries"

function summary(item: Collection): CollectionSummary {
  return {
    id: item._id.toString(),
    name: item.name,
    description: item.description,
    color: item.color,
    count: item.mediaIds.length,
    shareToken: item.shareToken ?? null,
  }
}

export function listCollections(userId: Types.ObjectId) {
  return CollectionModel.aggregate<CollectionSummary>([
    { $match: { userId } },
    { $sort: { updatedAt: -1, _id: -1 } },
    {
      $project: {
        _id: 0,
        id: { $toString: "$_id" },
        name: 1,
        description: 1,
        color: 1,
        count: { $size: "$mediaIds" },
        shareToken: { $ifNull: ["$shareToken", null] },
      },
    },
  ])
}

export async function ownerCollection(userId: Types.ObjectId, id: string) {
  if (!isObjectId(id)) return null
  return CollectionModel.findOne({ userId, _id: id }).lean()
}

export async function ownedIds(userId: Types.ObjectId, ids: string[]) {
  const members = ids.map((id) => new Types.ObjectId(id))
  if (
    members.length &&
    (await MediaModel.countDocuments({ userId, _id: { $in: members } })) !== members.length
  )
    throw new HttpError(404, "One or more files are unavailable. Refresh your library.")
  return members
}

export async function createCollection(userId: Types.ObjectId, input: CollectionInput) {
  const { ids = [], ...details } = input
  const mediaIds = await ownedIds(userId, ids)
  const collection = await CollectionModel.create({ userId, ...details, mediaIds })
  return summary(collection)
}

function publicFiles(collection: Collection) {
  // A link never grants new permissions. Resolve current visibility at read time.
  return {
    userId: collection.userId,
    _id: { $in: collection.mediaIds },
    visibility: "public" as const,
  }
}

export function publicCount(collection: Collection) {
  return MediaModel.countDocuments(publicFiles(collection))
}

export async function changeCollection(
  userId: Types.ObjectId,
  id: string,
  input: CollectionChange,
) {
  const owner = { userId, _id: id }
  const update = { returnDocument: "after" as const }
  let changed: Collection | null
  switch (input.action) {
    case "add": {
      const members = await ownedIds(userId, input.ids)
      // Test the size of the union in the same write. Concurrent additions cannot
      // exceed the limit and adding an existing item remains idempotent.
      changed = await CollectionModel.findOneAndUpdate(
        {
          ...owner,
          $expr: { $lte: [{ $size: { $setUnion: ["$mediaIds", members] } }, COLLECTION_SIZE] },
        },
        { $addToSet: { mediaIds: { $each: members } } },
        update,
      ).lean()
      if (!changed && (await CollectionModel.exists(owner)))
        throw new HttpError(409, `A collection can hold up to ${COLLECTION_SIZE} files.`)
      break
    }
    case "remove":
      changed = await CollectionModel.findOneAndUpdate(
        owner,
        { $pull: { mediaIds: { $in: input.ids.map((value) => new Types.ObjectId(value)) } } },
        update,
      ).lean()
      break
    case "edit": {
      const { name, description, color } = input
      changed = await CollectionModel.findOneAndUpdate(
        owner,
        { $set: { name, description, color } },
        update,
      ).lean()
      break
    }
    case "share": {
      const current = await ownerCollection(userId, id)
      if (!current) throw new HttpError(404, "Collection not found.")
      if (Boolean(current.shareToken) === input.enabled) return summary(current)
      if (input.enabled && !(await publicCount(current)))
        throw new HttpError(409, "Add a public file before creating a link.")
      changed = await CollectionModel.findOneAndUpdate(
        { ...owner, shareToken: current.shareToken ?? null },
        input.enabled ? { $set: { shareToken: generateToken(18) } } : { $unset: { shareToken: 1 } },
        update,
      ).lean()
      if (!changed) throw new HttpError(409, "Sharing settings changed. Refresh the collection.")
      break
    }
  }
  if (!changed) throw new HttpError(404, "Collection not found.")
  return summary(changed)
}

export async function deleteCollection(userId: Types.ObjectId, id: string) {
  const result = await CollectionModel.deleteOne({ userId, _id: id })
  if (!result.deletedCount) throw new HttpError(404, "Collection not found.")
}

export async function sharedCollection(shareToken: string, page: number) {
  if (!/^[a-f0-9]{36}$/.test(shareToken)) return null
  await dbConnect()
  const collection = await CollectionModel.findOne({ shareToken }).lean()
  if (!collection) return null
  const owner = await UserModel.findOne({ _id: collection.userId, role: { $ne: ROLE.banned } })
    .select("username")
    .lean()
  if (!owner) return null
  const { name, description, color } = collection
  return {
    name,
    description,
    color,
    username: owner.username,
    ...(await listMedia(publicFiles(collection), page)),
  }
}
