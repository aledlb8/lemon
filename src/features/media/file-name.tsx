"use client"

import { IconChevronDown } from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function FileName({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)

  useEffect(() => {
    const title = heading.current
    if (!title || expanded) return
    const observer = new ResizeObserver(() => setClipped(title.scrollWidth > title.clientWidth))
    observer.observe(title)
    return () => observer.disconnect()
  }, [expanded])

  return (
    <div className="flex min-w-0 items-start gap-1">
      <h1
        ref={heading}
        title={name}
        id="file-name"
        className={cn(
          "min-w-0 text-xl font-semibold leading-8 tracking-tight sm:text-2xl",
          expanded ? "wrap-anywhere" : "truncate",
        )}
      >
        {name}
      </h1>
      {clipped && (
        <Button
          variant="ghost"
          size="icon"
          className="size-8 sm:size-8"
          aria-expanded={expanded}
          aria-controls="file-name"
          aria-label={expanded ? "Collapse filename" : "Show full filename"}
          onClick={() => setExpanded(!expanded)}
        >
          <IconChevronDown className={expanded ? "rotate-180" : undefined} />
        </Button>
      )}
    </div>
  )
}
