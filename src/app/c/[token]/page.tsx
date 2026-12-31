import { IconArrowUpRight, IconFolderFilled } from "@tabler/icons-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PublicHeader } from "@/components/public-header"
import { PostcardGallery } from "@/features/landing/postcard-gallery"
import { ArchiveButton } from "@/features/media/archive-button"
import { Gallery } from "@/features/media/gallery"
import { COLLECTION_COLORS } from "@/lib/library"
import { POSTCARDS } from "@/lib/postcards"
import { getSessionUser } from "@/server/auth/session"
import { sharedCollection } from "@/server/media/collections"
import { pageNumber } from "@/server/pagination"

export const metadata: Metadata = {
  title: "Shared collection",
  robots: { index: false, follow: false },
}

const example = {
  color: "citron",
  name: "Italian summer",
  description:
    "Six photochrom prints from the Italian coast and lakes. Open a postcard to see it up close, or make your own version in Studio.",
  username: "Lemon",
} as const

export default async function CollectionPage({ params, searchParams }: PageProps<"/c/[token]">) {
  const { token } = await params
  const page = pageNumber((await searchParams).page)
  const [collection, user] = await Promise.all([
    token === "italy" ? example : sharedCollection(token, page),
    getSessionUser(),
  ])
  if (!collection) notFound()
  const sample = !("media" in collection)
  const count = sample ? POSTCARDS.length : collection.pagination.total
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-8">
      <PublicHeader signedIn={!!user} />
      <main className="space-y-8">
        <header className="space-y-4 pt-10 pb-2 sm:pt-14">
          <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
            <IconFolderFilled
              color={COLLECTION_COLORS[collection.color]}
              className="size-6 drop-shadow-xs"
            />
            {sample ? "Sample collection" : `Shared by @${collection.username}`}
            <span aria-hidden="true">·</span>
            {count} {count === 1 ? "file" : "files"}
          </p>
          <h1 className="font-editorial text-5xl leading-[1.1] font-medium tracking-[-.05em] italic wrap-anywhere sm:text-6xl">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="text-muted-foreground max-w-xl leading-relaxed whitespace-pre-line wrap-anywhere">
              {collection.description}
            </p>
          )}
        </header>
        {sample ? (
          <>
            <ArchiveButton items={POSTCARDS} name={example.name} />
            <PostcardGallery />
            <a
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
              target="_blank"
              rel="noopener noreferrer"
              href="https://github.com/aledlb8/lemon/blob/master/docs/postcards.md"
            >
              Prints from the Library of Congress <IconArrowUpRight className="size-4" />
            </a>
          </>
        ) : (
          <Gallery
            key={collection.pagination.page}
            archiveName={collection.name}
            media={collection.media}
            pagination={collection.pagination}
            basePath={`/c/${token}`}
            showVisibility={false}
          />
        )}
      </main>
    </div>
  )
}
