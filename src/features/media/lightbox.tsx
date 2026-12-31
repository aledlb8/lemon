"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"

type LightboxProps<T extends { id: string }> = {
  items: readonly T[]
  activeId: string | null
  onSelect: (id: string | null) => void
  title: (item: T) => string
  children: (item: T) => ReactNode
  actions: (item: T) => ReactNode
}

export function Lightbox<T extends { id: string }>({
  items,
  activeId,
  onSelect,
  title,
  actions,
  children,
}: LightboxProps<T>) {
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90 backdrop-blur-lg" />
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
          {/* Keep navigation in place as different image ratios and video metadata load. */}
          <div className="grid h-[min(80dvh,124vw,calc(100dvh-8rem),60rem)] grid-cols-1 grid-rows-1 place-items-center">
            {children(current)}
          </div>
          <div className="bg-card mx-auto mt-3 flex max-w-2xl flex-wrap items-center gap-1 rounded-xl border p-1.5 shadow-lg sm:mt-4 sm:flex-nowrap sm:gap-2 sm:p-2">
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
              className="min-w-0 truncate text-center text-sm max-sm:order-first max-sm:w-full max-sm:px-1.5 max-sm:py-1 sm:flex-1"
              title={title(current)}
              aria-live="polite"
            >
              {title(current)}
            </Dialog.Title>
            <Button
              size="icon"
              variant="secondary"
              className="max-sm:mr-auto"
              aria-label="Next file"
              disabled={!next}
              onClick={() => next && onSelect(next.id)}
            >
              <IconChevronRight />
            </Button>
            {actions(current)}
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
