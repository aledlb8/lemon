"use client"

import { IconUpload } from "@tabler/icons-react"
import { useState } from "react"
import { EmptyState } from "@/components/ui/empty-state"
import { Pagination } from "@/components/ui/pagination"
import type { MediaItem, PageInfo } from "@/lib/contracts"
import { previewKind } from "@/lib/media"
import { MediaCard } from "./media-card"
import { MediaDialog } from "./media-dialog"
import { SharedActions } from "./shared-actions"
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
  const selection = useFileSelection(media)
  return (
    <>
      {archiveName && media.length > 0 && (
        <SharedActions
          selection={selection}
          name={archiveName}
          items={media}
          pagination={pagination}
        />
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
            selection={selection.forCard(item.id)}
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
