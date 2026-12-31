"use client"

import * as Primitive from "@radix-ui/react-dialog"
import { IconX } from "@tabler/icons-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

type DialogProps = {
  title: string
  description: string
  trigger?: ReactNode
  children: ReactNode
  className?: string
  busy?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Dialog({
  title,
  description,
  trigger,
  children,
  className,
  open,
  onOpenChange,
  busy = false,
}: DialogProps) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>}
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[3px]" />
        <Primitive.Content
          className={cn(
            "bg-card fixed top-1/2 left-1/2 z-50 grid grid-cols-[minmax(0,1fr)] max-h-[88dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto rounded-2xl border p-5 shadow-xl outline-none sm:p-6",
            className,
          )}
        >
          <div className="space-y-1 pr-10">
            <Primitive.Title className="text-xl font-semibold tracking-tight">
              {title}
            </Primitive.Title>
            <Primitive.Description className="text-muted-foreground text-sm wrap-anywhere">
              {description}
            </Primitive.Description>
          </div>
          {children}
          <Primitive.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
              disabled={busy}
              className="absolute right-4 top-4"
            >
              <IconX />
            </Button>
          </Primitive.Close>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
