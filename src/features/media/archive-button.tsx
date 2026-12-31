"use client"

import { IconFileZip, IconX } from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { archiveEntries, portableName } from "@/lib/archive"
import { downloadBlob } from "@/lib/client"
import { MAX_SELECTION } from "@/lib/library"

type Props = {
  items: Parameters<typeof archiveEntries>[0]
  name: string
  label?: string
  compact?: boolean
}

export function ArchiveButton({ items, name, label = "Download ZIP", compact = false }: Props) {
  const [progress, setProgress] = useState<number | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  const active = progress !== null

  async function download() {
    if (abort.current) {
      abort.current.abort()
      return
    }
    if (!items.length || items.length > MAX_SELECTION) return
    const controller = new AbortController()
    abort.current = controller
    const entries = archiveEntries(items)
    setProgress(0)
    let current = ""
    // Fetch sequentially. The download endpoint re-checks access for every file.
    async function* files() {
      for (const [i, file] of entries.entries()) {
        current = file.name
        setProgress(i + 1)
        const response = await fetch(file.src, { signal: controller.signal, redirect: "error" })
        if (!response.ok) throw new Error("Unavailable")
        const body = await response.blob()
        if (!body.size || (file.size !== undefined && body.size !== file.size))
          throw new Error("Incomplete file")
        yield { input: body, name: file.name }
      }
    }
    try {
      const { downloadZip } = await import("client-zip")
      const data = await downloadZip(files()).blob()
      if (!controller.signal.aborted) downloadBlob(data, `${portableName(name)}.zip`)
    } catch {
      if (!controller.signal.aborted)
        toast.error(
          current
            ? `Couldn’t download ${current}. Refresh and try again.`
            : "Couldn’t prepare the ZIP. Please try again.",
        )
    } finally {
      abort.current = null
      setProgress(null)
    }
  }

  return (
    <Button
      variant="outline"
      size={compact ? "sm" : "default"}
      disabled={!active && !items.length}
      onClick={download}
      title={active ? "Cancel download" : `Download ${items.length} files as ZIP`}
    >
      {active ? (
        <>
          <IconX />
          <span className={compact ? "sr-only" : undefined}>Cancel</span>
          <span aria-live="polite">
            {progress}/{items.length}
          </span>
        </>
      ) : (
        <>
          <IconFileZip />
          {label}
        </>
      )}
    </Button>
  )
}
