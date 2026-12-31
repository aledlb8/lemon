import { AdminUsers } from "@/features/admin/admin-users"
import { listUsers } from "@/server/admin/users"
import { pageUser } from "@/server/auth/session"
import { pageNumber } from "@/server/pagination"

export const metadata = { title: "User management", robots: { index: false } }

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  await pageUser({ admin: true })
  const result = await listUsers(pageNumber((await searchParams).page))
  return <AdminUsers {...result} />
}
