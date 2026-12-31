"use client"

import { IconUpload } from "@tabler/icons-react"
import { useState } from "react"
import { EmptyState } from "@/components/ui/empty-state"
import { Pagination } from "@/components/ui/pagination"
import type { MediaItem, PageInfo } from "@/lib/contracts"
import { previewKind } from "@/lib/media"
import { MediaCard } from "./media-card"
import { MediaDialog } from "./media-dialog"

type GalleryProps = {
  media: MediaItem[]
  pagination: PageInfo
  basePath: string
  showVisibility?: boolean
  editable?: boolean
}

export function Gallery({
  media,
  pagination,
  basePath,
  showVisibility = true,
  editable = false,
}: GalleryProps) {
  const [activeId, setActiveId] = useState<string | null>(null)

  return (
    <>
      <section aria-label="Files" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {media.length === 0 && (
          <EmptyState
            icon={IconUpload}
            title={showVisibility ? "No uploads yet" : "No public uploads yet"}
            description={
              editable
                ? "Send something from ShareX to get started."
                : "There are no files to display."
            }
          />
        )}
        {media.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            editable={editable}
            showVisibility={showVisibility}
            onPreview={setActiveId}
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
