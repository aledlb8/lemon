import type { Types } from "mongoose"
import { cache } from "react"
import type { MediaItem, MediaStats } from "@/lib/contracts"
import { IMAGE_TYPES, VIDEO_TYPES } from "@/lib/media"
import { dbConnect } from "@/server/db"
import { type Media, MediaModel } from "@/server/models/media"
import { newestFirst, offset, paginate } from "@/server/pagination"
import { isObjectId } from "@/server/validation"
import { hasPublicSource } from "./access"

const GALLERY_SIZE = 24

export const findMedia = cache(async (id: string) => {
  if (!isObjectId(id)) return null
  await dbConnect()
  return MediaModel.findById(id).lean()
})

export function mediaInfo(item: Media): MediaItem {
  return {
    id: item._id.toString(),
    originalName: item.originalName,
    size: item.size,
    contentType: item.contentType,
    visibility: item.visibility,
    ...(item.visibility === "private" && hasPublicSource(item) && { hasPublicCopy: true }),
    createdAt: item.createdAt.toISOString(),
  }
}

type MediaFilter = {
  userId: Types.ObjectId
  visibility?: "public"
  _id?: { $in: Types.ObjectId[] }
}

export async function listMedia(
  filter: MediaFilter,
  page: number,
  size = GALLERY_SIZE,
  total?: number,
) {
  const pagination = paginate(page, size, total ?? (await MediaModel.countDocuments(filter)))
  const items = await MediaModel.find(filter)
    .select("originalName contentType size visibility createdAt storage legacyBlobUrl")
    .sort(newestFirst)
    .skip(offset(pagination))
    .limit(pagination.pageSize)
    .lean()
  return { media: items.map(mediaInfo), pagination }
}

export async function mediaStats(userId: Types.ObjectId): Promise<MediaStats> {
  const [stats] = await MediaModel.aggregate<Omit<MediaStats, "lastUpload"> & { lastUpload: Date }>(
    [
      { $match: { userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          totalSize: { $sum: "$size" },
          favoriteCount: { $sum: { $cond: ["$favorite", 1, 0] } },
          publicCount: { $sum: { $cond: [{ $eq: ["$visibility", "public"] }, 1, 0] } },
          imageCount: { $sum: { $cond: [{ $in: ["$contentType", IMAGE_TYPES] }, 1, 0] } },
          videoCount: { $sum: { $cond: [{ $in: ["$contentType", VIDEO_TYPES] }, 1, 0] } },
          lastUpload: { $max: "$createdAt" },
        },
      },
    ],
  )
  return {
    total: stats?.total ?? 0,
    totalSize: stats?.totalSize ?? 0,
    favoriteCount: stats?.favoriteCount ?? 0,
    publicCount: stats?.publicCount ?? 0,
    imageCount: stats?.imageCount ?? 0,
    videoCount: stats?.videoCount ?? 0,
    lastUpload: stats?.lastUpload.toISOString() ?? null,
  }
}
