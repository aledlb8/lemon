export const ROLE = { banned: -1, user: 0, admin: 1 } as const
export type Role = (typeof ROLE)[keyof typeof ROLE]

export const VISIBILITIES = ["public", "private"] as const
export type Visibility = (typeof VISIBILITIES)[number]

export type Account = {
  id: string
  username: string
  email: string
  role: Role
  defaultVisibility: Visibility
  hasUploadKey: boolean
  createdAt: string
  updatedAt: string
}

export type MediaItem = {
  id: string
  originalName: string
  contentType: string
  size: number
  visibility: Visibility
  hasPublicCopy?: boolean
  createdAt: string
}

export type MediaStats = {
  total: number
  totalSize: number
  favoriteCount: number
  publicCount: number
  imageCount: number
  videoCount: number
  lastUpload: string | null
}

export type InviteItem = {
  id: string
  code: string
  createdAt: string
}

export type AdminInvite = InviteItem & {
  usedAt: string | null
  usedBy: string | null
  usedByUsername: string | null
  ownedByUsername: string | null
}

export type AdminUser = Pick<
  Account,
  "id" | "username" | "email" | "role" | "createdAt" | "updatedAt"
> & {
  invitedBy: string | null
  inviteCode: string | null
}

export type PageInfo = { page: number; pageSize: number; total: number }
