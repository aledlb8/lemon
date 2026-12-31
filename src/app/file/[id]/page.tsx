import {
  IconArrowLeft,
  IconDownload,
  IconFile,
  IconPhoto,
  IconVideo,
  IconWand,
} from "@tabler/icons-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
  const Icon = kind === "image" ? IconPhoto : kind === "video" ? IconVideo : IconFile
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col items-start gap-6 px-5 py-8 lg:py-12">
      <Button variant="ghost" size="sm" asChild>
        <Link href={viewer ? "/dashboard" : "/"}>
          <IconArrowLeft /> {viewer ? "Dashboard" : "Lemon"}
        </Link>
      </Button>
      <Card className="w-full border-2">
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <CardTitle>
              <h1 className="flex items-center gap-2 break-all text-2xl font-semibold">
                <Icon className="size-6 shrink-0" />
                {item.originalName}
              </h1>
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              <Badge variant={item.visibility === "public" ? "default" : "secondary"}>
                {item.visibility}
              </Badge>
              <span>{formatSize(item.size)}</span>
              <span>·</span>
              <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {kind === "image" && (
              <Button asChild variant="outline">
                <Link prefetch={false} href={`/studio?file=${item.id}`}>
                  <IconWand /> Open in Studio
                </Link>
              </Button>
            )}
            <Button asChild>
              <a href={`/api/media/${item.id}/download`}>
                <IconDownload /> Download
              </a>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {item.hasPublicCopy && <StorageNotice />}
          <MediaPreview item={item} />
        </CardContent>
      </Card>
    </main>
  )
}
