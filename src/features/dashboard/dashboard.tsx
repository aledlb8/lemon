import { IconKey, IconUpload, IconUsers } from "@tabler/icons-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Gallery } from "@/features/media/gallery"
import {
  type Account,
  type InviteItem,
  type MediaItem,
  type MediaStats,
  type PageInfo,
  ROLE,
} from "@/lib/contracts"
import { AccountDialog } from "./account-dialog"
import { InviteDialog } from "./invite-dialog"
import { Refresh, SignOut } from "./navigation"
import { UploadSettings } from "./upload-settings"

type DashboardProps = {
  user: Account
  origin: string
  stats: MediaStats
  media: MediaItem[]
  pagination: PageInfo
  invitations: { invites: InviteItem[]; pagination: PageInfo }
}

export function Dashboard({ user, origin, stats, media, pagination, invitations }: DashboardProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-5 py-8 lg:py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome back,{" "}
            <Link
              href={`/u/${user.username}`}
              className="text-primary break-all underline decoration-primary/60 decoration-2 underline-offset-4 hover:decoration-primary"
            >
              {user.username}
            </Link>
          </h1>
          <AccountDialog user={user} stats={stats} />
        </div>
        <nav aria-label="Account" className="flex flex-wrap items-center gap-2">
          {invitations.pagination.total > 0 && <InviteDialog {...invitations} />}
          {user.role === ROLE.admin && (
            <>
              <Button variant="outline" asChild>
                <Link href="/admin/users">
                  <IconUsers /> Users
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/invites">
                  <IconKey /> Invites
                </Link>
              </Button>
            </>
          )}
          <SignOut />
        </nav>
      </header>
      <UploadSettings
        key={user.id}
        origin={origin}
        visibility={user.defaultVisibility}
        hasKey={user.hasUploadKey}
      />
      <header className="flex items-center justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <IconUpload /> Your uploads
          </h2>
          <p className="text-muted-foreground text-sm">
            {stats.total} item{stats.total === 1 ? "" : "s"} stored
          </p>
        </div>
        <Refresh />
      </header>
      <Gallery media={media} pagination={pagination} basePath="/dashboard" editable />
    </main>
  )
}
