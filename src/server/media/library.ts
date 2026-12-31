import type { Types } from "mongoose"
import { hasFilters, type LibraryItem, type LibraryQuery, MAX_SELECTION } from "@/lib/library"
import { IMAGE_TYPES, VIDEO_TYPES } from "@/lib/media"
import { HttpError } from "@/server/http/errors"
import { MediaModel } from "@/server/models/media"
import { newestFirst, offset, paginate } from "@/server/pagination"
import { ownedIds, ownerCollection, publicCount } from "./collections"
import type { OrganizeInput } from "./library-input"
import { mediaInfo } from "./queries"

const sortOrders = {
  newest: newestFirst,
  oldest: { createdAt: 1, _id: 1 },
  name: { originalName: 1, _id: 1 },
  size: { size: -1, _id: -1 },
} as const

function kindFilter(kind: LibraryQuery["kind"]) {
  if (kind === "image") return { contentType: { $in: IMAGE_TYPES } }
  if (kind === "video") return { contentType: { $in: VIDEO_TYPES } }
  if (kind === "file") return { contentType: { $nin: [...IMAGE_TYPES, ...VIDEO_TYPES] } }
  return {}
}

export async function listLibrary(
  userId: Types.ObjectId,
  query: LibraryQuery,
  page: number,
  size = MAX_SELECTION,
  total?: number,
) {
  const collection = query.collection ? await ownerCollection(userId, query.collection) : null
  if (query.collection && !collection) throw new HttpError(404, "Collection not found.")

  // Treat the search box as literal text, including filenames such as "v2[1].png".
  const text = query.q ? new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null
  const filter = {
    userId,
    ...kindFilter(query.kind),
    ...(query.starred && { favorite: true }),
    ...(query.visibility !== "all" && { visibility: query.visibility }),
    ...(collection && { _id: { $in: collection.mediaIds } }),
    ...(text && { $or: [{ originalName: text }, { tags: text }, { note: text }] }),
  }

  const [count, sharedCount] = await Promise.all([
    !hasFilters(query) && !collection && total !== undefined
      ? total
      : MediaModel.countDocuments(filter),
    collection ? publicCount(collection) : 0,
  ])
  const pagination = paginate(page, size, count)
  const results = MediaModel.find(filter)
    .select(
      "originalName contentType size visibility createdAt storage legacyBlobUrl favorite tags note",
    )
    .sort(sortOrders[query.sort])
    .skip(offset(pagination))
    .limit(pagination.pageSize)
  if (query.sort === "name") results.collation({ locale: "en", strength: 2, numericOrdering: true })
  const items = await results.lean()
  const media = items.map(
    (item): LibraryItem => ({
      ...mediaInfo(item),
      favorite: item.favorite ?? false,
      note: item.note ?? "",
      tags: item.tags ?? [],
    }),
  )
  return { media, pagination, sharedCount }
}

export async function organizeMedia(userId: Types.ObjectId, input: OrganizeInput) {
  if (input.action === "details") {
    const { note, tags } = input
    const result = await MediaModel.updateOne({ _id: input.id, userId }, { $set: { note, tags } })
    if (!result.matchedCount) throw new HttpError(404, "File not found.")
    return
  }
  const ids = await ownedIds(userId, input.ids)
  await MediaModel.updateMany({ userId, _id: { $in: ids } }, { $set: { favorite: input.favorite } })
}
