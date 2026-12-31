import type { PageInfo } from "@/lib/contracts"

export function pageNumber(value?: string | string[] | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

export function pageSize(value: string | null, fallback: number, max = 200) {
  if (value === null) return fallback
  const size = Number(value)
  return Number.isSafeInteger(size) ? Math.min(max, Math.max(1, size)) : fallback
}

export function paginate(requested: number, pageSize: number, total: number): PageInfo {
  const page = Math.min(requested, Math.max(1, Math.ceil(total / pageSize)))
  return { page, pageSize, total }
}

export function offset(info: PageInfo) {
  return (info.page - 1) * info.pageSize
}

export const newestFirst = { createdAt: -1, _id: -1 } as const
