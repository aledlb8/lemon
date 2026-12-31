"use client"

import { IconDownload, IconWand } from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Lightbox } from "@/features/media/lightbox"
import { POSTCARDS, type Postcard, postcardSrc } from "@/lib/postcards"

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

export function PostcardGallery() {
  const [active, setActive] = useState<string | null>(null)
  return (
    <>
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Postcards">
        {POSTCARDS.map((card, index) => (
          <article key={card.id} className="group bg-card rounded-2xl border p-2 shadow-xs">
            <button
              type="button"
              id={`preview-${card.id}`}
              aria-label={`Preview ${card.title}`}
              onClick={() => setActive(card.id)}
              className="bg-muted relative block aspect-[4/3] w-full overflow-hidden rounded-[.6rem]"
            >
              <Image
                src={postcardSrc(card.id)}
                alt={card.alt}
                fill
                priority={index === 0}
                className="scale-[1.16] object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.21]"
              />
            </button>
            <div className="flex items-center justify-between gap-1 pt-2 pr-1 pl-2">
              <h2 className="text-sm font-semibold">{card.title}</h2>
              <PostcardActions card={card} />
            </div>
          </article>
        ))}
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
              priority
              className="object-contain"
            />
          </div>
        )}
      </Lightbox>
    </>
  )
}
