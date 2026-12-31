import { AdminInvites } from "@/features/admin/admin-invites"
import { listInvites } from "@/server/admin/invites"
import { pageUser } from "@/server/auth/session"
import { pageNumber } from "@/server/pagination"

export const metadata = { title: "Invite management", robots: { index: false } }

export default async function AdminInvitesPage({ searchParams }: PageProps<"/admin/invites">) {
  await pageUser({ admin: true })
  const result = await listInvites(pageNumber((await searchParams).page))
  return <AdminInvites {...result} />
}
