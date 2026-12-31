import { IconUpload, IconUser } from "@tabler/icons-react"
import { notFound } from "next/navigation"
import { PublicHeader } from "@/components/public-header"
import { Gallery } from "@/features/media/gallery"
import { ProfileTools } from "@/features/media/profile-tools"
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
  const filters = await searchParams
  const canManage = canManageMedia(viewer, owner._id)
  const showVisibility = canManage && filters.view !== "public"
  const path = `/u/${owner.username}`
  const page = pageNumber(filters.page)
  const gallery = await listMedia(
    showVisibility ? { userId: owner._id } : { userId: owner._id, visibility: "public" },
    page,
  )
  const total = gallery.pagination.total

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-8">
      <PublicHeader signedIn={!!viewer} />
      <main className="flex w-full flex-col gap-8 py-10">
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
        {canManage && <ProfileTools path={path} showPrivate={showVisibility} />}
        <Gallery
          {...gallery}
          showVisibility={showVisibility}
          basePath={canManage && !showVisibility ? `${path}?view=public` : path}
        />
      </main>
    </div>
  )
}
