import { IconUpload, IconUser } from "@tabler/icons-react"
import { notFound } from "next/navigation"
import { Gallery } from "@/features/media/gallery"
import { getSessionUser } from "@/server/auth/session"
import { dbConnect } from "@/server/db"
import { canManageMedia } from "@/server/media/access"
import { listMedia } from "@/server/media/queries"
import { UserModel } from "@/server/models/user"
import { pageNumber } from "@/server/pagination"
import { usernameSchema } from "@/server/validation"

export async function generateMetadata({ params }: PageProps<"/u/[username]">) {
  const username = usernameSchema.safeParse((await params).username)
  return { title: username.success ? `@${username.data}` : "Gallery" }
}

export default async function UserGalleryPage({
  params,
  searchParams,
}: PageProps<"/u/[username]">) {
  const username = usernameSchema.safeParse((await params).username)
  if (!username.success) notFound()

  await dbConnect()
  const [owner, viewer] = await Promise.all([
    UserModel.findOne({ username: username.data }).select("username").lean(),
    getSessionUser(),
  ])
  if (!owner) notFound()
  const showVisibility = canManageMedia(viewer, owner._id)
  const page = pageNumber((await searchParams).page)
  const gallery = await listMedia(
    showVisibility ? { userId: owner._id } : { userId: owner._id, visibility: "public" },
    page,
  )
  const total = gallery.pagination.total

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-5 py-8 lg:py-12">
      <header className="flex items-center gap-3 border-b pb-6">
        <div className="bg-primary/10 text-primary grid size-16 shrink-0 place-items-center rounded-full">
          <IconUser className="size-8" />
        </div>
        <div className="min-w-0 space-y-1">
          <h1 className="break-all text-3xl font-semibold tracking-tight">@{owner.username}</h1>
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <IconUpload className="size-4" />
            {total} upload{total === 1 ? "" : "s"}
          </p>
        </div>
      </header>
      <Gallery {...gallery} showVisibility={showVisibility} basePath={`/u/${owner.username}`} />
    </main>
  )
}
