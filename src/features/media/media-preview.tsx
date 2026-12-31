"use client"

import { IconFileText, IconPhotoOff, IconPlayerPlayFilled } from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { MediaItem } from "@/lib/contracts"
import { fileExtension, previewKind } from "@/lib/media"
import { cn } from "@/lib/utils"
import { FullImage } from "./full-image"

type PreviewProps = {
  eager?: boolean
  item: MediaItem
  mode?: "card" | "dialog" | "page"
}

function VideoThumbnail({ src, onError }: { src: string; onError: () => void }) {
  const container = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)

  // Defer metadata and the first frame until the card actually enters the viewport.
  useEffect(() => {
    if (!container.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true)
        observer.disconnect()
      }
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  return (
    <span ref={container} className="bg-muted/50 relative grid h-full place-items-center">
      {visible && (
        <video
          src={src}
          inert
          playsInline
          muted
          preload="metadata"
          onLoadedMetadata={({ currentTarget: video }) => {
            // Some WebKit ports send a media fragment as part of the HTTP path.
            if (video.duration > 0.1 && video.seekable.length) video.currentTime = 0.1
          }}
          onError={onError}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
      )}
      <span className="bg-background/90 relative grid size-12 place-items-center rounded-full shadow motion-safe:transition-transform motion-safe:group-hover:scale-105">
        <IconPlayerPlayFilled className="size-5" />
      </span>
    </span>
  )
}

export function MediaPreview({ item, eager = false, mode = "page" }: PreviewProps) {
  const [failed, setFailed] = useState(false)
  const kind = previewKind(item.contentType)
  const compact = mode === "card"
  const src = `/api/media/${item.id}/preview`

  if (!kind || failed) {
    return (
      <span
        className={cn(
          "flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl p-4 text-center text-sm",
          mode === "dialog"
            ? "bg-card text-card-foreground"
            : "bg-muted/30 text-muted-foreground h-full",
        )}
      >
        {failed ? <IconPhotoOff className="size-9" /> : <IconFileText className="size-9" />}
        <span>
          {failed ? "Preview unavailable" : fileExtension(item.originalName).toUpperCase()}
        </span>
        {!compact && !failed && <span>Download the file to open it.</span>}
        {failed && mode === "dialog" && (
          <Link
            href={`/file/${item.id}`}
            prefetch={false}
            className="text-primary underline underline-offset-4"
          >
            Check file availability
          </Link>
        )}
      </span>
    )
  }

  if (kind === "video") {
    if (compact) return <VideoThumbnail src={src} onError={() => setFailed(true)} />

    return (
      // biome-ignore lint/a11y/useMediaCaption: Uploaded videos do not include a separate caption track.
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        aria-label={item.originalName}
        className={cn(
          "mx-auto w-full rounded-xl object-contain",
          mode === "dialog" ? "max-h-full" : "max-h-[min(75dvh,calc(100dvh-7rem))]",
        )}
      />
    )
  }

  // Direct, unoptimized requests retain session cookies and bypass Next's shared image cache.
  if (!compact)
    return (
      <FullImage src={src} alt={item.originalName} mode={mode} onError={() => setFailed(true)} />
    )

  return (
    <span className="relative block size-full">
      <Image
        src={`${src}?size=thumb`}
        alt={item.originalName}
        fill
        unoptimized
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        onError={() => setFailed(true)}
        className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
      />
    </span>
  )
}
