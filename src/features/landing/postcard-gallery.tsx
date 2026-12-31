"use client"

import { IconCheck, IconDownload, IconWand } from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Lightbox } from "@/features/media/lightbox"
import { SharedActions } from "@/features/media/shared-actions"
import { useFileSelection } from "@/features/media/use-file-selection"
import { POSTCARDS, type Postcard, postcardSrc } from "@/lib/postcards"
import { cn } from "@/lib/utils"

function PostcardActions({ card, compact = false }: { card: Postcard; compact?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      <Button asChild variant="ghost" size="icon">
        <a
          href={postcardSrc(card.id)}
          aria-label={`Download ${card.title}`}
          download={`${card.title}.webp`}
          title="Download"
        >
          <IconDownload />
        </a>
      </Button>
      <Button asChild size={compact ? "icon" : "sm"} variant={compact ? "lemon" : "secondary"}>
        <Link
          href={`/studio?sample=${card.id}`}
          aria-label={`Open ${card.title} in Studio`}
          title="Open in Studio"
        >
          <IconWand />
          {!compact && "Edit"}
        </Link>
      </Button>
    </div>
  )
}

export function PostcardGallery({ name }: { name: string }) {
  const selection = useFileSelection(POSTCARDS)
  const [active, setActive] = useState<string | null>(null)
  return (
    <>
      <SharedActions selection={selection} name={name} items={POSTCARDS} />
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Postcards">
        {POSTCARDS.map((card, index) => {
          const pick = selection.forCard(card.id)
          return (
            <article
              key={card.id}
              className={cn(
                "group bg-card rounded-2xl border p-2 shadow-xs",
                pick?.checked && "ring-foreground ring-2",
              )}
            >
              <button
                type="button"
                id={`preview-${card.id}`}
                aria-label={`${pick ? "Select" : "Preview"} ${card.title}`}
                aria-pressed={pick?.checked}
                onClick={pick ? pick.toggle : () => setActive(card.id)}
                className="bg-muted relative block aspect-[4/3] w-full overflow-hidden rounded-[.6rem]"
              >
                <Image
                  src={postcardSrc(card.id)}
                  alt={card.alt}
                  fill
                  preload={index === 0}
                  className="scale-[1.16] object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.21]"
                />
                {pick && (
                  <span
                    className={cn(
                      "absolute top-2 left-2 grid size-7 place-items-center rounded-lg border shadow-xs",
                      pick.checked ? "bg-lemon text-ink" : "bg-card",
                    )}
                  >
                    {pick.checked && <IconCheck className="size-4" />}
                  </span>
                )}
              </button>
              <div className="flex min-h-11 items-center justify-between gap-1 pt-2 pr-1 pl-2">
                <h2 className="text-sm font-semibold">{card.title}</h2>
                {!pick && <PostcardActions card={card} />}
              </div>
            </article>
          )
        })}
      </section>
      <Lightbox
        items={POSTCARDS}
        activeId={active}
        onSelect={setActive}
        title={(card) => card.title}
        actions={(card) => <PostcardActions card={card} compact />}
      >
        {(card) => (
          <div className="relative h-[min(70dvh,48rem)]">
            <Image
              src={postcardSrc(card.id)}
              key={card.id}
              alt={card.alt}
              fill
              loading="eager"
              className="object-contain"
            />
          </div>
        )}
      </Lightbox>
    </>
  )
}
