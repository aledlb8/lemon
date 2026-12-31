import { IconDownload, IconEye, IconLock, IconWand } from "@tabler/icons-react"
import type { Metadata } from "next"
import Link from "next/link"
import { PublicHeader } from "@/components/public-header"
import { Button } from "@/components/ui/button"
import { FileName } from "@/features/media/file-name"
import { MediaPreview } from "@/features/media/media-preview"
import { StorageNotice } from "@/features/media/storage-notice"
import { formatDate, formatSize } from "@/lib/formatting"
import { previewKind } from "@/lib/media"
import { appOrigin } from "@/server/http/origin"
import { loadFile } from "@/server/media/load-file"
import { mediaInfo } from "@/server/media/queries"
import { UserModel } from "@/server/models/user"

type Props = PageProps<"/file/[id]">

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const { file } = await loadFile(id)
  if (file.visibility !== "public") {
    return {
      title: file.originalName,
      robots: { index: false, follow: false },
    }
  }

  const owner = await UserModel.findById(file.userId).select("username").lean()
  const title = file.originalName
  const description = `Shared by @${owner?.username ?? "user"} · ${formatSize(file.size)}`
  const origin = appOrigin()
  const images =
    previewKind(file.contentType) === "image" ? [`${origin}/api/media/${id}/og`] : undefined
  return {
    title,
    description,
    openGraph: { title, description, url: `${origin}/file/${id}`, type: "article", images },
    twitter: { title, description, card: images ? "summary_large_image" : "summary", images },
  }
}

export default async function FilePage({ params }: Props) {
  const { file, viewer } = await loadFile((await params).id)
  const item = mediaInfo(file)
  const kind = previewKind(item.contentType)
  const Visibility = item.visibility === "public" ? IconEye : IconLock
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8">
      <PublicHeader signedIn={!!viewer} showStudio={kind !== "image"} />
      <main className="space-y-5 py-6 sm:space-y-6 sm:py-9">
        <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <FileName key={item.id} name={item.originalName} />
            <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 capitalize">
                <Visibility className="size-4" />
                {item.visibility}
              </span>
              <span>{formatSize(item.size)}</span>
              <time dateTime={item.createdAt} title={formatDate(item.createdAt)}>
                {new Date(item.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </time>
            </div>
          </div>
          <div className="flex shrink-0 gap-2 md:pt-1">
            {kind === "image" && (
              <Button
                asChild
                variant="outline"
                className="max-sm:flex-1 max-sm:px-2 max-sm:text-[.8125rem]"
              >
                <Link prefetch={false} href={`/studio?file=${item.id}`}>
                  <IconWand /> Open in Studio
                </Link>
              </Button>
            )}
            <Button
              asChild
              variant="lemon"
              className="max-sm:flex-1 max-sm:px-2 max-sm:text-[.8125rem]"
            >
              <a href={`/api/media/${item.id}/download`}>
                <IconDownload /> Download
              </a>
            </Button>
          </div>
        </header>
        {item.hasPublicCopy && <StorageNotice />}
        <MediaPreview item={item} />
      </main>
    </div>
  )
}
