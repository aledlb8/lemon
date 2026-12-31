"use client"

import {
  IconFolderFilled,
  IconFolderMinus,
  IconFolderPlus,
  IconSelectAll,
  IconSquareCheck,
  IconStar,
  IconStarOff,
  IconUpload,
  IconWand,
  IconX,
} from "@tabler/icons-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { LemonMark } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { ArchiveButton } from "@/features/media/archive-button"
import { MediaCard } from "@/features/media/media-card"
import { MediaDialog } from "@/features/media/media-dialog"
import { useFileSelection } from "@/features/media/use-file-selection"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import type { MediaStats, PageInfo } from "@/lib/contracts"
import { formatSize } from "@/lib/formatting"
import {
  COLLECTION_COLORS,
  type CollectionSummary,
  hasFilters,
  type LibraryItem,
  type LibraryQuery,
  libraryHref,
} from "@/lib/library"
import { previewKind } from "@/lib/media"
import { CollectionActions } from "./collection-actions"
import { AddFiles } from "./collection-form"
import { FileDetails } from "./file-details"
import { LibraryFilters } from "./library-filters"
import { Refresh } from "./navigation"
import styles from "./selection.module.css"

type GridProps = {
  media: LibraryItem[]
  pagination: PageInfo
  origin: string
  collections: CollectionSummary[]
  collection?: CollectionSummary
  sharedCount: number
  stats: MediaStats
  query: LibraryQuery
  upload: () => void
}

function LibraryEmpty({
  query,
  collection,
  upload,
}: Pick<GridProps, "query" | "collection" | "upload">) {
  const filtered = hasFilters(query)
  const favorites = query.starred && !query.q && query.kind === "all" && query.visibility === "all"
  return (
    <div className="bg-background col-span-full grid min-h-[20rem] justify-items-center gap-3 rounded-2xl border border-dashed px-5 py-12 text-center">
      <LemonMark className="mb-2 size-16 -rotate-12" />
      <h2 className="text-2xl font-semibold tracking-tight">
        {favorites
          ? "No starred files"
          : filtered
            ? "No matching files"
            : collection
              ? "This collection is empty"
              : "No uploads yet"}
      </h2>
      <p className="text-muted-foreground max-w-sm text-sm leading-relaxed text-pretty">
        {favorites
          ? "Star a file in your library to find it here."
          : filtered
            ? "Try a different search or clear your filters."
            : collection
              ? "Upload here or select files from your library and choose Add to collection."
              : "Drop files here, paste a screenshot, or upload directly from ShareX."}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {filtered ? (
          <Button asChild variant="outline">
            <Link href={libraryHref({ collection: query.collection })}>Clear filters</Link>
          </Button>
        ) : (
          <>
            <Button onClick={upload} variant="lemon">
              <IconUpload /> Upload files
            </Button>
            {collection ? (
              <Button asChild variant="outline">
                <Link href="/dashboard">Browse library</Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link href="/studio">
                  <IconWand />
                  Try Studio
                </Link>
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function heading(query: LibraryQuery, collection?: CollectionSummary) {
  if (collection) return collection.name
  if (query.starred) return "Starred"
  if (query.visibility === "private") return "Private files"
  if (query.visibility === "public") return "Public files"
  return "All files"
}

export function LibraryGrid({
  media,
  pagination,
  origin,
  collections,
  collection,
  sharedCount,
  stats,
  query,
  upload,
}: GridProps) {
  const router = useRouter()
  const [active, setActive] = useState<string | null>(null)
  const { selected, selecting, all, forCard, start, finish, toggleAll } = useFileSelection(media)
  const [details, setDetails] = useState<LibraryItem | null>(null)
  const [add, setAdd] = useState<string[] | null>(null)
  const { pending, run } = useMutation()
  const picked = selected.map((item) => item.id)
  const starred = selected.length > 0 && selected.every((item) => item.favorite)
  const { total } = pagination

  function star() {
    run(async () => {
      await request("/api/media", "PATCH", { action: "favorite", ids: picked, favorite: !starred })
      finish()
      toast.success(starred ? "Removed from Starred." : "Added to Starred.")
    })
  }

  function remove(files: string[]) {
    if (!collection) return
    run(async () => {
      await request(`/api/collections/${collection.id}`, "PATCH", { action: "remove", ids: files })
      finish()
      toast.success(`Removed from ${collection.name}. Files kept in the library.`)
    })
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5">
            {collection && (
              <IconFolderFilled
                color={COLLECTION_COLORS[collection.color]}
                className="size-8 shrink-0"
              />
            )}
            <h1 className="text-3xl font-semibold tracking-[-.045em] wrap-anywhere sm:text-4xl">
              {heading(query, collection)}
            </h1>
          </div>
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {total} {total === 1 ? "file" : "files"}
            {!collection && !hasFilters(query) ? ` · ${formatSize(stats.totalSize)}` : null}
            {collection?.shareToken && ` · ${sharedCount} shared`}
          </p>
          {collection?.description && (
            <p className="text-muted-foreground max-w-2xl pt-1 text-sm leading-relaxed whitespace-pre-line wrap-anywhere">
              {collection.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Refresh />
          {media.length > 0 && (
            <Button
              variant="outline"
              className="max-sm:gap-1.5 max-sm:px-2.5 max-sm:text-[.8125rem]"
              onClick={() => (selecting ? finish() : start())}
            >
              <IconSquareCheck className={collection ? "max-[370px]:hidden" : undefined} />
              {selecting ? "Cancel" : "Select"}
            </Button>
          )}
          {collection && (
            <CollectionActions collection={collection} origin={origin} sharedCount={sharedCount} />
          )}
        </div>
      </header>
      <LibraryFilters query={query} />
      {selecting && (
        <fieldset
          className="bg-card sticky top-2 z-20 grid min-w-0 grid-cols-[1fr_auto_auto] items-center gap-1.5 rounded-xl border p-2 shadow-lg @[45rem]:flex @[45rem]:gap-2"
          aria-label="Selection"
        >
          <span
            className="mr-auto px-1 text-[.8125rem] font-semibold @[22rem]:px-2 @[22rem]:text-sm"
            aria-live="polite"
          >
            {picked.length} selected
          </span>
          <Button size="sm" variant="ghost" onClick={toggleAll}>
            <IconSelectAll />
            {all ? "Clear" : "Select page"}
          </Button>
          <div className={styles.actions}>
            <ArchiveButton
              items={selected}
              name={collection?.name ?? "Lemon selection"}
              label="ZIP"
              compact
            />
            <Button size="sm" variant="outline" disabled={!picked.length || pending} onClick={star}>
              {starred ? <IconStarOff /> : <IconStar />}
              {starred ? "Unstar" : "Star"}
            </Button>
            {collection && (
              <Button
                size="sm"
                variant="outline"
                disabled={!picked.length || pending}
                onClick={() => remove(picked)}
              >
                <IconFolderMinus />
                Remove
              </Button>
            )}
            <Button
              size="sm"
              variant="lemon"
              disabled={!picked.length || pending}
              aria-label="Add to collection"
              onClick={() => setAdd(picked)}
            >
              <IconFolderPlus />
              <span>
                Add<span className="hidden @[28rem]:inline"> to collection</span>
              </span>
            </Button>
          </div>
          <Button size="icon" variant="ghost" aria-label="End selection" onClick={finish}>
            <IconX />
          </Button>
        </fieldset>
      )}
      <section
        aria-label="Files"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4"
      >
        {!media.length && <LibraryEmpty query={query} collection={collection} upload={upload} />}
        {media.map((item, index) => (
          <MediaCard
            key={item.id}
            item={item}
            eager={index < 3}
            showVisibility
            onPreview={setActive}
            manage={{
              onTag: (tag) => router.push(libraryHref({ ...query, q: tag })),
              onDetails: () => setDetails(item),
              onAdd: () => setAdd([item.id]),
              onRemove: collection ? () => remove([item.id]) : undefined,
            }}
            selection={forCard(item.id)}
          />
        ))}
      </section>
      <Pagination basePath={libraryHref(query)} pagination={pagination} />
      <MediaDialog
        items={media.filter((item) => previewKind(item.contentType))}
        activeId={active}
        onSelect={setActive}
      />
      {details && <FileDetails item={details} close={() => setDetails(null)} />}
      {add && (
        <AddFiles
          ids={add}
          collections={collections.filter((item) => item.id !== collection?.id)}
          onClose={(saved) => {
            setAdd(null)
            if (saved) finish()
          }}
        />
      )}
    </>
  )
}
