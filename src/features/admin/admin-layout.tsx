import { IconArrowLeft, IconKey, IconUsers } from "@tabler/icons-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import type { PageInfo } from "@/lib/contracts"

type LayoutProps = {
  section: "users" | "invites"
  description: string
  counts: Record<string, number>
  pagination: PageInfo
  actions?: ReactNode
  children: ReactNode
}

export function AdminLayout({
  section,
  description,
  counts,
  pagination,
  actions,
  children,
}: LayoutProps) {
  const users = section === "users"
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-7 px-5 py-8 lg:py-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {users ? "User management" : "Invite management"}
          </h1>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <nav aria-label="Administration" className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            {users ? (
              <Link href="/admin/invites">
                <IconKey /> Invites
              </Link>
            ) : (
              <Link href="/admin/users">
                <IconUsers /> Users
              </Link>
            )}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <IconArrowLeft /> Dashboard
            </Link>
          </Button>
        </nav>
      </header>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Object.entries(counts).map(([label, count]) => (
          <div key={label} className="bg-card grid gap-1 rounded-xl border p-4">
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <section className="bg-card min-w-0 space-y-3 rounded-xl border p-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{users ? "Registered users" : "Invite codes"}</h2>
          {actions}
        </header>
        {children}
      </section>
      <Pagination basePath={`/admin/${section}`} pagination={pagination} />
    </main>
  )
}

export function ProfileLink({ username }: { username: string | null }) {
  if (!username) return <span className="text-muted-foreground">—</span>
  return (
    <Link
      href={`/u/${username}`}
      prefetch={false}
      className="text-primary font-medium underline-offset-4 hover:underline"
    >
      @{username}
    </Link>
  )
}
