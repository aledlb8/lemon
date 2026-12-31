import { ROLE, type Visibility } from "@/lib/contracts"
import type { Media } from "@/server/models/media"
import type { User } from "@/server/models/user"

type Viewer = Pick<User, "_id" | "role"> | null

export function canManageMedia(viewer: Viewer, ownerId: Media["userId"]) {
  return (
    !!viewer &&
    viewer.role !== ROLE.banned &&
    (viewer.role === ROLE.admin || viewer._id.equals(ownerId))
  )
}

export function canViewMedia(
  viewer: Viewer,
  item: { userId: Media["userId"]; visibility: Visibility },
) {
  return item.visibility === "public" || canManageMedia(viewer, item.userId)
}

export function hasPublicSource(file: Pick<Media, "storage" | "legacyBlobUrl">) {
  return !file.storage || Boolean(file.legacyBlobUrl)
}
