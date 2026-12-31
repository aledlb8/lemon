"use client"

import { IconDownload, IconWand } from "@tabler/icons-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import type { MediaItem } from "@/lib/contracts"
import { previewKind } from "@/lib/media"
import { Lightbox } from "./lightbox"
import { MediaPreview } from "./media-preview"

type MediaDialogProps = {
  items: MediaItem[]
  activeId: string | null
  onSelect: (id: string | null) => void
}

export function MediaDialog(props: MediaDialogProps) {
  return (
    <Lightbox
      {...props}
      title={(item) => item.originalName}
      actions={(item) => (
        <>
          {previewKind(item.contentType) === "image" && (
            <Button asChild variant="lemon" size="icon">
              <Link
                href={`/studio?file=${item.id}`}
                aria-label="Open in Studio"
                title="Open in Studio"
                prefetch={false}
              >
                <IconWand />
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="icon">
            <a aria-label="Download" title="Download" href={`/api/media/${item.id}/download`}>
              <IconDownload />
            </a>
          </Button>
        </>
      )}
    >
      {(item) => <MediaPreview key={item.id} item={item} mode="dialog" />}
    </Lightbox>
  )
}
