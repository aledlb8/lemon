import type { MediaItem, Visibility } from "./contracts"

export const COLLECTION_COLORS = {
  citron: "#ffda45",
  peach: "#ff956b",
  lilac: "#c1a4fc",
  lagoon: "#81bffd",
  mint: "#8ad6b8",
  rose: "#ffaec8",
} as const

export type CollectionColor = keyof typeof COLLECTION_COLORS
export const COLLECTION_SIZE = 500
export const MAX_SELECTION = 24
export const SEARCH_LENGTH = 100
export const NOTE_LENGTH = 600
export const TAG_LIMIT = 10
export const TAG_LENGTH = 32

export type LibraryItem = MediaItem & { favorite: boolean; note: string; tags: string[] }
export type CollectionDetails = { name: string; description: string; color: CollectionColor }
export type CollectionSummary = CollectionDetails & {
  id: string
  count: number
  shareToken: string | null
}

const kinds = ["all", "image", "video", "file"] as const
const orders = ["newest", "oldest", "name", "size"] as const

export type LibraryQuery = {
  q: string
  collection: string
  starred: boolean
  visibility: Visibility | "all"
  kind: (typeof kinds)[number]
  sort: (typeof orders)[number]
}

type Input = Record<string, string | string[] | undefined> | URLSearchParams

function value(params: Input, key: string) {
  const item = params instanceof URLSearchParams ? params.get(key) : params[key]
  return typeof item === "string" ? item : ""
}

export function libraryQuery(params: Input): LibraryQuery {
  const visibility = value(params, "visibility")
  return {
    q: value(params, "q").replaceAll("\0", " ").trim().slice(0, SEARCH_LENGTH),
    collection: value(params, "collection"),
    starred: value(params, "starred") === "1",
    visibility: visibility === "private" || visibility === "public" ? visibility : "all",
    kind: kinds.find((kind) => kind === value(params, "kind")) ?? "all",
    sort: orders.find((order) => order === value(params, "sort")) ?? "newest",
  }
}

export function libraryHref(query: Partial<LibraryQuery> = {}) {
  const params = new URLSearchParams()
  if (query.collection) params.set("collection", query.collection)
  if (query.starred) params.set("starred", "1")
  if (query.visibility && query.visibility !== "all") params.set("visibility", query.visibility)
  if (query.q?.trim()) params.set("q", query.q.trim())
  if (query.kind && query.kind !== "all") params.set("kind", query.kind)
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort)
  return params.size ? `/dashboard?${params}` : "/dashboard"
}

export function hasFilters(query: LibraryQuery) {
  return !!query.q || query.starred || query.visibility !== "all" || query.kind !== "all"
}

export function parseTags(text: string) {
  return [
    ...new Set(
      text
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]
}
