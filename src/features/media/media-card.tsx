"use client"

import { IconCopy, IconDotsVertical, IconEye, IconEyeOff, IconTrash } from "@tabler/icons-react"
import Link from "next/link"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import type { MediaItem } from "@/lib/contracts"
import { formatSize } from "@/lib/formatting"
import { previewKind } from "@/lib/media"
import { MediaPreview } from "./media-preview"
import { StorageNotice } from "./storage-notice"

type MediaCardProps = {
  item: MediaItem
  editable: boolean
  showVisibility: boolean
  onPreview: (id: string) => void
}

export function MediaCard({ item, editable, showVisibility, onPreview }: MediaCardProps) {
  const { pending, run } = useMutation()
  const { copy } = useCopyToClipboard()
  const actions = useRef<HTMLButtonElement>(null)
  const [confirm, setConfirm] = useState(false)
  const { id, originalName, visibility } = item
  const href = `/file/${id}`
  const api = `/api/media/${id}`
  const kind = previewKind(item.contentType)
  const isPublic = visibility === "public"
  const target = isPublic ? "private" : "public"

  function toggle() {
    run(async () => {
      await request(api, "PATCH", { visibility: target })
      toast.success(`File is now ${target}.`)
    })
  }

  function remove() {
    run(async () => {
      await request(api, "DELETE")
      toast.success("File deleted.")
    })
  }

  return (
    <Card className="group min-w-0 gap-3 border border-transparent transition-colors hover:border-primary/50">
      <div className="bg-muted/50 relative -mt-4 aspect-video overflow-hidden">
        {kind ? (
          <button
            type="button"
            id={`preview-${id}`}
            aria-label={`Preview ${originalName}`}
            onClick={() => onPreview(id)}
            className="block size-full cursor-pointer focus-visible:-outline-offset-4"
          >
            <MediaPreview item={item} mode="card" />
          </button>
        ) : (
          <Link prefetch={false} href={href} aria-label={`Open ${originalName}`}>
            <MediaPreview item={item} mode="card" />
          </Link>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              ref={actions}
              variant="secondary"
              size="icon"
              disabled={pending}
              className="absolute right-2 top-2"
              aria-label={`Actions for ${originalName}`}
            >
              <IconDotsVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => copy(new URL(href, window.location.origin).href)}>
              <IconCopy /> Copy link
            </DropdownMenuItem>
            {editable && (
              <>
                <DropdownMenuItem onSelect={toggle}>
                  {isPublic ? <IconEyeOff /> : <IconEye />} Make {target}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                  <IconTrash /> Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <CardHeader className="min-w-0 gap-2">
        <CardTitle className="truncate">
          <Link
            prefetch={false}
            href={href}
            className="hover:text-primary hover:underline underline-offset-4"
          >
            {originalName}
          </Link>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-2">
          <span>{formatSize(item.size)}</span>
          {showVisibility && (
            <Badge variant={isPublic ? "default" : "secondary"}>
              {isPublic ? <IconEye /> : <IconEyeOff />}
              {visibility}
            </Badge>
          )}
          {kind && (
            <Badge variant="outline" className="capitalize">
              {kind}
            </Badge>
          )}
        </CardDescription>
        {item.hasPublicCopy && <StorageNotice />}
      </CardHeader>
      {confirm && (
        <ConfirmDialog
          open
          returnFocus={actions}
          onOpenChange={setConfirm}
          title="Delete file?"
          description={`${originalName} will be permanently deleted.`}
          accept="Delete file"
          destructive
          onConfirm={remove}
        />
      )}
    </Card>
  )
}
