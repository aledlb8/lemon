import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { TOOLS } from "@/features/studio/composition"
import type { StudioSource } from "@/features/studio/image-source"
import { Studio } from "@/features/studio/studio"
import { previewKind } from "@/lib/media"
import { POSTCARDS, postcardSrc } from "@/lib/postcards"
import { getSessionUser } from "@/server/auth/session"
import { loadFile } from "@/server/media/load-file"

export const metadata: Metadata = {
  title: "Studio",
  description: "Frame, annotate and export a screenshot in your browser. No account required.",
}

export default async function StudioPage({ searchParams }: PageProps<"/studio">) {
  const { file, sample, tool } = await searchParams
  let source: StudioSource
  if (file !== undefined) {
    if (typeof file !== "string") notFound()
    const { file: item } = await loadFile(file)
    if (previewKind(item.contentType) !== "image") notFound()
    source = { src: `/api/media/${item._id}/preview`, name: item.originalName, sample: false }
  } else {
    const card = POSTCARDS.find((card) => card.id === sample) ?? POSTCARDS[0]
    source = { src: postcardSrc(card.id), name: card.title, sample: true }
  }
  const initialTool = TOOLS.find((key) => key === tool) ?? "frame"
  return (
    <Studio
      key={`${source.src}-${initialTool}`}
      source={source}
      initialTool={initialTool}
      signedIn={!!(await getSessionUser())}
    />
  )
}
