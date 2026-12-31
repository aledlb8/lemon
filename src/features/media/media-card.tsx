"use client"

import {
  IconCheck,
  IconCopy,
  IconDots,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFolderMinus,
  IconFolderPlus,
  IconLock,
  IconNote,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconWand,
} from "@tabler/icons-react"
import Link from "next/link"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import type { MediaItem } from "@/lib/contracts"
import { formatSize } from "@/lib/formatting"
import type { LibraryItem } from "@/lib/library"
import { previewKind } from "@/lib/media"
import { cn } from "@/lib/utils"
import { MediaPreview } from "./media-preview"
import { StorageNotice } from "./storage-notice"

type Management = {
  onAdd: () => void
  onDetails: () => void
  onTag: (tag: string) => void
  onRemove?: () => void
  selection?: { checked: boolean; toggle: () => void }
}

type MediaCardProps = {
  eager: boolean
  showVisibility: boolean
  onPreview: (id: string) => void
} & ({ item: MediaItem; manage?: never } | { item: LibraryItem; manage: Management })

export function MediaCard({ item, manage, eager, showVisibility, onPreview }: MediaCardProps) {
  const { pending, run } = useMutation()
  const { copy } = useCopyToClipboard()
  const actions = useRef<HTMLButtonElement>(null)
  const [confirm, setConfirm] = useState<"delete" | "publish" | null>(null)
  const { id, originalName, visibility } = item
  const href = `/file/${id}`
  const api = `/api/media/${id}`
  const kind = previewKind(item.contentType)
  const isPublic = visibility === "public"
  const target = isPublic ? "private" : "public"
  const selection = manage?.selection

  function toggle() {
    run(async () => {
      await request(api, "PATCH", { visibility: target })
      toast.success(`File is now ${target}.`)
    })
  }

  function remove() {
    run(async () => {
      await request(api, "DELETE")
      toast.success("File deleted.")
    })
  }

  function favorite(value: boolean) {
    run(async () => {
      await request("/api/media", "PATCH", { action: "favorite", ids: [id], favorite: value })
    })
  }

  return (
    <article
      className={cn(
        "bg-card group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-xs transition-colors hover:border-input",
        selection?.checked && "ring-foreground ring-2",
      )}
    >
      <div className="bg-muted/60 relative aspect-[8/5] overflow-hidden">
        {selection ? (
          <button
            type="button"
            onClick={selection.toggle}
            className="block size-full focus-visible:-outline-offset-4"
            aria-label={`Select ${originalName}`}
            aria-pressed={selection.checked}
          >
            <MediaPreview item={item} mode="card" eager={eager} />
            <span
              className={cn(
                "absolute top-2 left-2 grid size-7 place-items-center rounded-lg border shadow-xs",
                selection.checked ? "bg-lemon text-ink" : "bg-card",
              )}
            >
              {selection.checked && <IconCheck className="size-4" />}
            </span>
          </button>
        ) : kind ? (
          <button
            type="button"
            id={`preview-${id}`}
            aria-label={`Preview ${originalName}`}
            onClick={() => onPreview(id)}
            className="block size-full cursor-pointer focus-visible:-outline-offset-4"
          >
            <MediaPreview item={item} mode="card" eager={eager} />
          </button>
        ) : (
          <Link
            className="block size-full focus-visible:-outline-offset-4"
            prefetch={false}
            href={href}
            aria-label={`Open ${originalName}`}
          >
            <MediaPreview item={item} mode="card" eager={eager} />
          </Link>
        )}
        {manage && !selection && (
          <Button
            variant="outline"
            size="icon"
            className={cn(
              "absolute top-2 right-2 size-9 rounded-full border-transparent bg-card/95 shadow-xs sm:size-8",
              !item.favorite &&
                "[@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
            )}
            aria-label={`${item.favorite ? "Unstar" : "Star"} ${originalName}`}
            aria-pressed={item.favorite}
            title={item.favorite ? "Unstar" : "Star"}
            disabled={pending}
            onClick={() => favorite(!item.favorite)}
          >
            {item.favorite ? <IconStarFilled className="text-[#d39300]" /> : <IconStar />}
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2 px-3.5 py-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate text-sm font-semibold" title={originalName}>
            {selection ? (
              originalName
            ) : (
              <Link prefetch={false} href={href} className="underline-offset-4 hover:underline">
                {originalName}
              </Link>
            )}
          </h3>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span>{formatSize(item.size)}</span>
            {showVisibility && (
              <span className="inline-flex items-center gap-1 capitalize">
                {isPublic ? <IconEye className="size-3.5" /> : <IconLock className="size-3.5" />}
                {visibility}
              </span>
            )}
            {manage && item.note && <IconNote className="size-3.5" aria-label="Has a note" />}
          </div>
        </div>
        {!selection && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                ref={actions}
                variant="ghost"
                size="icon"
                disabled={pending}
                className="-mr-1.5"
                aria-label={`Actions for ${originalName}`}
              >
                <IconDots className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => copy(new URL(href, window.location.origin).href)}>
                <IconCopy /> {isPublic ? "Copy link" : "Copy private link"}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`${api}/download`}>
                  <IconDownload /> Download
                </a>
              </DropdownMenuItem>
              {kind === "image" && (
                <DropdownMenuItem asChild>
                  <Link href={`/studio?file=${id}`} prefetch={false}>
                    <IconWand /> Open in Studio
                  </Link>
                </DropdownMenuItem>
              )}
              {manage && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={manage.onAdd}>
                    <IconFolderPlus /> Add to collection
                  </DropdownMenuItem>
                  {manage.onRemove && (
                    <DropdownMenuItem onSelect={manage.onRemove}>
                      <IconFolderMinus /> Remove from collection
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={manage.onDetails}>
                    <IconNote /> Notes &amp; tags
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={isPublic ? toggle : () => setConfirm("publish")}>
                    {isPublic ? <IconEyeOff /> : <IconEye />} Make {target}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}>
                    <IconTrash /> Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {manage && item.tags.length > 0 && !selection && (
        <div className="flex min-w-0 gap-1 px-3 pb-3">
          {item.tags.slice(0, 2).map((tag) => (
            <button
              type="button"
              key={tag}
              title={tag}
              onClick={() => manage.onTag(tag)}
              className="bg-muted text-muted-foreground hover:bg-accent min-h-6 truncate rounded-md px-2 text-xs"
            >
              #{tag}
            </button>
          ))}
          {item.tags.length > 2 && (
            <button
              type="button"
              onClick={manage.onDetails}
              className="text-muted-foreground px-1 text-xs"
            >
              +{item.tags.length - 2}
            </button>
          )}
        </div>
      )}
      {item.hasPublicCopy && (
        <div className="px-3 pb-3">
          <StorageNotice />
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          open
          returnFocus={actions}
          onOpenChange={(open) => {
            if (!open) setConfirm(null)
          }}
          title={confirm === "delete" ? "Delete file?" : "Make file public?"}
          description={
            confirm === "delete"
              ? `${originalName} will be permanently deleted from your library and all collections.`
              : `Anyone can view ${originalName} on your profile and in any shared collections containing it.`
          }
          accept={confirm === "delete" ? "Delete file" : "Make public"}
          destructive={confirm === "delete"}
          onConfirm={confirm === "delete" ? remove : toggle}
        />
      )}
    </article>
  )
}
