"use client"

import {
  IconCheck,
  IconCloudUpload,
  IconCopy,
  IconEye,
  IconFile,
  IconLoader2,
  IconLock,
  IconPlus,
  IconUpload,
  IconX,
} from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useFileInput } from "@/hooks/use-file-input"
import { errorMessage, request, uploadFile } from "@/lib/client"
import { type MediaItem, VISIBILITIES, type Visibility } from "@/lib/contracts"
import { formatSize } from "@/lib/formatting"
import type { CollectionSummary } from "@/lib/library"
import { MAX_FILE_SIZE, previewKind } from "@/lib/media"
import { cn } from "@/lib/utils"

const LIMIT = 10

type Entry = {
  id: number
  file: File
  media?: MediaItem
  status: "ready" | "sending" | "done" | "failed"
  error?: string
}

type Props = {
  defaultVisibility: Visibility
  collection?: CollectionSummary
  open: boolean
  setOpen: (open: boolean) => void
}

function Thumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (previewKind(file.type) !== "image" || file.size > MAX_FILE_SIZE) return
    const url = URL.createObjectURL(file)
    setUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return (
    <span className="bg-muted relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg">
      {url ? (
        <Image fill src={url} unoptimized alt="" className="object-cover" />
      ) : (
        <IconFile className="text-muted-foreground size-5" />
      )}
    </span>
  )
}

function FileRow({ entry, busy, remove }: { entry: Entry; busy: boolean; remove: () => void }) {
  const { file, status, media, error } = entry
  const { copy, copiedId } = useCopyToClipboard()
  return (
    <li className="flex items-center gap-2.5 py-2">
      <Thumbnail file={file} />
      <div className="min-w-0 flex-1 text-sm">
        {media && !busy ? (
          <Link
            prefetch={false}
            href={`/file/${media.id}`}
            className="block truncate font-medium underline-offset-4 hover:underline"
          >
            {file.name}
          </Link>
        ) : (
          <p className="truncate font-medium">{file.name}</p>
        )}
        <p
          className={cn("text-muted-foreground text-xs wrap-anywhere", error && "text-destructive")}
        >
          {error || `${formatSize(file.size)}${media ? ` · ${media.visibility}` : ""}`}
        </p>
      </div>
      {status === "sending" && (
        <IconLoader2 aria-label="Uploading" className="size-5 motion-safe:animate-spin" />
      )}
      {status === "done" && media && (
        <Button
          size="icon"
          variant="ghost"
          title="Copy file link"
          aria-label={`Copy link to ${file.name}`}
          onClick={() => copy(new URL(`/file/${media.id}`, location.origin).href)}
        >
          {copiedId ? <IconCheck /> : <IconCopy />}
        </Button>
      )}
      {status !== "done" && !busy && (
        <Button size="icon" variant="ghost" aria-label={`Remove ${file.name}`} onClick={remove}>
          <IconX />
        </Button>
      )}
    </li>
  )
}

export function WebUpload({ defaultVisibility, collection, open, setOpen }: Props) {
  const [queue, setQueue] = useState<Entry[]>([])
  const [visibility, setVisibility] = useState<Visibility | null>(null)
  const [busy, setBusy] = useState(false)
  const counter = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const access = visibility ?? defaultVisibility
  const done = queue.filter((e) => e.status === "done").length
  const finished = done > 0 && done === queue.length
  const hasSavedFile = queue.some((entry) => entry.media)

  function choose(files: File[]) {
    if (busy || !files.length) return
    if (queue.length + files.length > LIMIT) {
      toast.error(`Choose up to ${LIMIT} files at a time.`)
      return
    }
    const entries = files.map((file): Entry => ({ id: ++counter.current, file, status: "ready" }))
    setQueue((prev) => [...prev, ...entries])
    setOpen(true)
  }
  const dragging = useFileInput(choose, open)

  function close() {
    if (busy) return
    setOpen(false)
    setQueue([])
    setVisibility(null)
  }

  function update(id: number, changes: Partial<Entry>) {
    setQueue((prev) => prev.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)))
  }

  async function upload() {
    if (busy || !queue.length) return
    setVisibility(access)
    setBusy(true)
    const saved = new Map<number, MediaItem>()
    try {
      for (const { id, file, status, media } of queue) {
        if (status === "done") continue
        update(id, { status: "sending", error: undefined })
        try {
          const result = media ?? (await uploadFile(file, access))
          saved.set(id, result)
          update(id, { media: result, status: collection ? "sending" : "done" })
        } catch (error) {
          update(id, { status: "failed", error: errorMessage(error) })
        }
      }
      if (collection && saved.size) {
        try {
          await request(`/api/collections/${collection.id}`, "PATCH", {
            action: "add",
            ids: [...saved.values()].map((item) => item.id),
          })
          for (const id of saved.keys()) update(id, { status: "done" })
        } catch (error) {
          // Keep the saved IDs so retrying an attachment never uploads another copy.
          for (const id of saved.keys())
            update(id, { status: "failed", error: `Saved to All files. ${errorMessage(error)}` })
        }
      }
      if (saved.size) router.refresh()
    } finally {
      setBusy(false)
    }
  }

  const remaining = queue.length - done
  return (
    <>
      {dragging && !open && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-content-center justify-items-center gap-3 rounded-2xl border-2 border-dashed border-ring bg-background/95 text-xl font-semibold">
          <IconCloudUpload className="size-12" />
          Drop files to review
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (value) setOpen(true)
          else close()
        }}
        title={finished ? "Upload complete" : "Upload files"}
        description={
          finished
            ? `${done} ${done === 1 ? "file" : "files"} saved to ${collection?.name ?? "your library"}.`
            : collection
              ? `Add files to “${collection.name}” and your library.`
              : "Review files and visibility before uploading."
        }
        trigger={
          <Button variant="lemon" className="px-3 sm:px-4">
            <IconUpload />
            Upload
          </Button>
        }
        busy={busy}
      >
        <input
          hidden
          ref={input}
          multiple
          type="file"
          aria-label="Choose files"
          onChange={(e) => {
            choose(Array.from(e.target.files ?? []))
            e.target.value = ""
          }}
        />
        {queue.length < LIMIT && !busy && !finished && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              "bg-background hover:bg-muted grid place-items-center gap-1.5 rounded-xl border border-dashed border-input px-3 text-sm font-semibold",
              queue.length ? "py-3" : "py-8",
              dragging && "bg-highlight border-ring",
            )}
          >
            {queue.length ? (
              <span className="flex items-center gap-1">
                <IconPlus className="size-4" />
                Add more files
              </span>
            ) : (
              <>
                <IconCloudUpload className="mb-1 size-9" stroke={1.5} />
                <span>Choose files, drop or paste</span>
                <span className="text-muted-foreground text-xs font-normal">
                  Up to {LIMIT} files · 4.5 MB each
                </span>
              </>
            )}
          </button>
        )}
        {!!queue.length && (
          <ul
            className="max-h-[32dvh] divide-y overflow-y-auto"
            aria-label="Selected files"
            aria-live="polite"
          >
            {queue.map((entry) => (
              <FileRow
                key={entry.id}
                entry={entry}
                busy={busy}
                remove={() => setQueue((prev) => prev.filter((item) => item !== entry))}
              />
            ))}
          </ul>
        )}
        {!finished && (
          <fieldset className="space-y-2" disabled={busy || hasSavedFile}>
            <legend className="mb-2 text-sm font-medium">Visibility</legend>
            <div className="flex gap-2">
              {VISIBILITIES.map((value) => (
                <Button
                  className="flex-1 capitalize"
                  variant={value === access ? "default" : "outline"}
                  aria-pressed={value === access}
                  key={value}
                  onClick={() => setVisibility(value)}
                >
                  {value === "public" ? <IconEye /> : <IconLock />}
                  {value}
                </Button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">
              {access === "private"
                ? "Hidden from your public profile and shared collections."
                : collection?.shareToken
                  ? "Visible on your profile and through the active collection link."
                  : "Anyone can view these files on your public profile."}
            </p>
            {hasSavedFile && !busy && (
              <p className="text-muted-foreground text-xs">
                Retries keep this visibility. You can change individual files in the library.
              </p>
            )}
          </fieldset>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {finished ? (
            <Button onClick={close}>
              <IconCheck />
              Done
            </Button>
          ) : (
            <>
              <Button disabled={busy} variant="ghost" onClick={close}>
                Cancel
              </Button>
              <Button variant="lemon" onClick={upload} disabled={busy || !remaining}>
                {busy
                  ? `Uploading ${done} / ${queue.length}`
                  : queue.some((e) => e.status === "failed")
                    ? "Retry remaining"
                    : remaining
                      ? `Upload ${remaining} ${remaining === 1 ? "file" : "files"}`
                      : "Upload files"}
              </Button>
            </>
          )}
        </div>
      </Dialog>
    </>
  )
}
