import { IconLoader2 } from "@tabler/icons-react"
import { Suspense } from "react"
import { Dashboard } from "@/features/dashboard/dashboard"
import { listOwnInvites } from "@/server/admin/invites"
import { accountInfo } from "@/server/auth/accounts"
import { pageUser } from "@/server/auth/session"
import { appOrigin } from "@/server/http/origin"
import { listMedia, mediaStats } from "@/server/media/queries"
import type { User } from "@/server/models/user"
import { pageNumber } from "@/server/pagination"

export const metadata = { title: "Dashboard", robots: { index: false } }

async function DashboardData({ user, page }: { user: User; page: number }) {
  const id = user._id
  const [stats, invitations] = await Promise.all([mediaStats(id), listOwnInvites(id, 1)])
  const gallery = await listMedia({ userId: id }, page, undefined, stats.total)
  return (
    <Dashboard
      user={accountInfo(user)}
      origin={appOrigin()}
      stats={stats}
      invitations={invitations}
      {...gallery}
    />
  )
}

function LoadingDashboard() {
  return (
    <div className="text-muted-foreground grid min-h-screen place-content-center">
      <p className="flex items-center gap-2" aria-live="polite">
        <IconLoader2 className="size-5 motion-safe:animate-spin" aria-hidden="true" /> Loading
        dashboard…
      </p>
    </div>
  )
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  // Resolve redirects before starting the streamed response.
  const [user, params] = await Promise.all([pageUser(), searchParams])
  return (
    <Suspense fallback={<LoadingDashboard />}>
      <DashboardData user={user} page={pageNumber(params.page)} />
    </Suspense>
  )
}
