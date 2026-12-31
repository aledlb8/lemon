"use client"

import { IconCopy, IconSquareCheck } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import type { MediaItem, PageInfo } from "@/lib/contracts"
import type { Postcard } from "@/lib/postcards"
import { ArchiveButton } from "./archive-button"
import type { useFileSelection } from "./use-file-selection"

type Item = MediaItem | Postcard
type Props = {
  items: readonly Item[]
  name: string
  pagination?: PageInfo
  selection: ReturnType<typeof useFileSelection<Item>>
}

export function SharedActions({ items, name, pagination, selection }: Props) {
  const { selected, selecting, start, finish } = selection
  const { copy } = useCopyToClipboard()
  const page = pagination && pagination.total > pagination.pageSize ? pagination.page : null

  function copyLinks() {
    const lines = selected.flatMap((item) => {
      if ("title" in item) return [`${item.title} — ${location.origin}/studio?sample=${item.id}`]
      if (item.visibility !== "public") return []
      return [`${item.originalName} — ${location.origin}/file/${item.id}`]
    })
    void copy(lines.join("\n"))
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.length > 1 && (
        <Button variant={selecting ? "default" : "outline"} onClick={selecting ? finish : start}>
          <IconSquareCheck />
          {selecting ? "Cancel" : "Select files"}
        </Button>
      )}
      <ArchiveButton
        items={selecting ? selected : items}
        name={page ? `${name} - ${page}` : name}
        label={!selecting && page ? "Download page (ZIP)" : "Download ZIP"}
      />
      {selecting && (
        <>
          <Button variant="outline" disabled={!selected.length} onClick={copyLinks}>
            <IconCopy /> Copy links
          </Button>
          <span className="text-muted-foreground px-1 text-sm" aria-live="polite">
            {selected.length} selected
          </span>
        </>
      )}
    </div>
  )
}
