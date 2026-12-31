"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import type { MediaItem } from "@/lib/contracts"
import { MediaPreview } from "./media-preview"

type MediaDialogProps = {
  items: MediaItem[]
  activeId: string | null
  onSelect: (id: string | null) => void
}

export function MediaDialog({ items, activeId, onSelect }: MediaDialogProps) {
  const index = items.findIndex((item) => item.id === activeId)
  const current = items[index]
  const previous = items[index - 1]
  const next = items[index + 1]

  if (!current) return null
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onSelect(null)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 w-[95vw] max-w-6xl -translate-x-1/2 -translate-y-1/2 outline-none"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            document.getElementById(`preview-${current.id}`)?.focus({ preventScroll: true })
          }}
          onKeyDown={(event) => {
            if (event.target instanceof HTMLVideoElement) return
            if (event.key === "ArrowLeft" && previous) onSelect(previous.id)
            if (event.key === "ArrowRight" && next) onSelect(next.id)
          }}
        >
          <MediaPreview key={current.id} item={current} mode="dialog" />
          <div className="bg-background mx-auto mt-4 flex max-w-2xl items-center gap-2 rounded-xl border p-2">
            <Button
              size="icon"
              variant="secondary"
              aria-label="Previous file"
              disabled={!previous}
              onClick={() => previous && onSelect(previous.id)}
            >
              <IconChevronLeft />
            </Button>
            <Dialog.Title
              className="min-w-0 flex-1 truncate text-center text-sm"
              aria-live="polite"
            >
              {current.originalName}
            </Dialog.Title>
            <Button
              size="icon"
              variant="secondary"
              aria-label="Next file"
              disabled={!next}
              onClick={() => next && onSelect(next.id)}
            >
              <IconChevronRight />
            </Button>
            <Dialog.Close asChild>
              <Button size="icon" variant="ghost" aria-label="Close preview">
                <IconX />
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
