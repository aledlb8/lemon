import { IconAlertTriangle } from "@tabler/icons-react"

export function StorageNotice() {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs text-primary">
      <IconAlertTriangle className="size-4 shrink-0" aria-hidden="true" />
      This file still has a public storage URL. Ask an administrator to finish moving it to private
      storage.
    </p>
  )
}
