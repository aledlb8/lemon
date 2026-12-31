"use client"

import { IconCopy, IconSquareCheck, IconUpload } from "@tabler/icons-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Pagination } from "@/components/ui/pagination"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import type { MediaItem, PageInfo } from "@/lib/contracts"
import { previewKind } from "@/lib/media"
import { ArchiveButton } from "./archive-button"
import { MediaCard } from "./media-card"
import { MediaDialog } from "./media-dialog"
import { useFileSelection } from "./use-file-selection"

type GalleryProps = {
  media: MediaItem[]
  pagination: PageInfo
  basePath: string
  showVisibility: boolean
  archiveName?: string
}

export function Gallery({
  media,
  pagination,
  basePath,
  showVisibility,
  archiveName,
}: GalleryProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const { selected, selecting, forCard, start, finish } = useFileSelection(media)
  const { copy } = useCopyToClipboard()
  const paginated = pagination.total > pagination.pageSize
  function copyList() {
    const files = selected.filter((item) => item.visibility === "public")
    void copy(
      files.map((item) => `${item.originalName} — ${location.origin}/file/${item.id}`).join("\n"),
    )
  }
  return (
    <>
      {archiveName && media.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {media.length > 1 && (
            <Button
              variant={selecting ? "default" : "outline"}
              onClick={selecting ? finish : start}
            >
              <IconSquareCheck />
              {selecting ? "Cancel" : "Select files"}
            </Button>
          )}
          <ArchiveButton
            items={selecting ? selected : media}
            name={paginated ? `${archiveName} - ${pagination.page}` : archiveName}
            label={!selecting && paginated ? "Download page (ZIP)" : "Download ZIP"}
          />
          {selecting && (
            <>
              <Button variant="outline" disabled={!selected.length} onClick={copyList}>
                <IconCopy /> Copy links
              </Button>
              <span className="text-muted-foreground px-1 text-sm" aria-live="polite">
                {selected.length} selected
              </span>
            </>
          )}
        </div>
      )}
      <section aria-label="Files" className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!media.length && (
          <EmptyState
            icon={IconUpload}
            title={showVisibility ? "No uploads yet" : "No public uploads yet"}
            description="There are no files to display."
          />
        )}
        {media.map((item, index) => (
          <MediaCard
            key={item.id}
            item={item}
            eager={index < 3}
            showVisibility={showVisibility}
            onPreview={setActiveId}
            selection={forCard(item.id)}
          />
        ))}
      </section>
      <Pagination basePath={basePath} pagination={pagination} />
      <MediaDialog
        items={media.filter((item) => previewKind(item.contentType))}
        activeId={activeId}
        onSelect={setActiveId}
      />
    </>
  )
}
