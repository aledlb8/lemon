"use client"

import * as Alert from "@radix-ui/react-alert-dialog"
import type { ReactElement, RefObject } from "react"
import { Button } from "./button"

type ConfirmDialogProps = {
  title: string
  description: string
  accept: string
  onConfirm: () => void
  destructive?: boolean
  returnFocus?: RefObject<HTMLButtonElement | null>
} & (
  | { children: ReactElement; open?: never; onOpenChange?: never }
  | { children?: never; open: boolean; onOpenChange: (open: boolean) => void }
)

export function ConfirmDialog({
  title,
  description,
  accept,
  onConfirm,
  children,
  destructive,
  returnFocus,
  open,
  onOpenChange,
}: ConfirmDialogProps) {
  return (
    <Alert.Root open={open} onOpenChange={onOpenChange}>
      {children && <Alert.Trigger asChild>{children}</Alert.Trigger>}
      <Alert.Portal>
        <Alert.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Alert.Content
          onCloseAutoFocus={(event) => {
            if (!returnFocus?.current) return
            event.preventDefault()
            returnFocus.current.focus({ preventScroll: true })
          }}
          className="bg-background fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-3 rounded-2xl border p-5 shadow-xl outline-none"
        >
          <Alert.Title className="text-lg font-semibold">{title}</Alert.Title>
          <Alert.Description className="text-muted-foreground text-sm wrap-anywhere">
            {description}
          </Alert.Description>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Alert.Cancel asChild>
              <Button variant="outline">Cancel</Button>
            </Alert.Cancel>
            <Alert.Action asChild>
              <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
                {accept}
              </Button>
            </Alert.Action>
          </div>
        </Alert.Content>
      </Alert.Portal>
    </Alert.Root>
  )
}
