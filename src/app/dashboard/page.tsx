import { IconLoader2 } from "@tabler/icons-react"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Dashboard } from "@/features/dashboard/dashboard"
import { type LibraryQuery, libraryQuery } from "@/lib/library"
import { listOwnInvites } from "@/server/admin/invites"
import { accountInfo } from "@/server/auth/accounts"
import { pageUser } from "@/server/auth/session"
import { HttpError } from "@/server/http/errors"
import { appOrigin } from "@/server/http/origin"
import { listCollections } from "@/server/media/collections"
import { listLibrary } from "@/server/media/library"
import { mediaStats } from "@/server/media/queries"
import type { User } from "@/server/models/user"
import { pageNumber } from "@/server/pagination"

export const metadata = { title: "Library", robots: { index: false } }

async function DashboardData({
  user,
  page,
  query,
}: {
  user: User
  page: number
  query: LibraryQuery
}) {
  const id = user._id
  const [stats, invitations, collections] = await Promise.all([
    mediaStats(id),
    listOwnInvites(id, 1),
    listCollections(id),
  ])
  const gallery = await listLibrary(id, query, page, undefined, stats.total).catch((error) => {
    if (error instanceof HttpError && error.status === 404) notFound()
    throw error
  })
  return (
    <Dashboard
      key={id.toString()}
      user={accountInfo(user)}
      origin={appOrigin()}
      stats={stats}
      invitations={invitations}
      collections={collections}
      query={query}
      {...gallery}
    />
  )
}

function LoadingDashboard() {
  return (
    <div className="text-muted-foreground grid min-h-screen place-content-center">
      <p className="flex items-center gap-2" aria-live="polite">
        <IconLoader2 className="size-5 motion-safe:animate-spin" aria-hidden="true" /> Loading
        library…
      </p>
    </div>
  )
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  // Resolve redirects before starting the streamed response.
  const [user, params] = await Promise.all([pageUser(), searchParams])
  return (
    <Suspense fallback={<LoadingDashboard />}>
      <DashboardData user={user} page={pageNumber(params.page)} query={libraryQuery(params)} />
    </Suspense>
  )
}
