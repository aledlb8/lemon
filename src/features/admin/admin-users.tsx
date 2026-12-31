import { Badge } from "@/components/ui/badge"
import { Table } from "@/components/ui/table"
import { ROLE, type Role } from "@/lib/contracts"
import { formatDate } from "@/lib/formatting"
import type { listUsers } from "@/server/admin/users"
import { BanButton } from "./admin-actions"
import { AdminLayout, ProfileLink } from "./admin-layout"

function RoleBadge({ role }: { role: Role }) {
  if (role === ROLE.admin) return <Badge>Admin</Badge>
  if (role === ROLE.banned) return <Badge variant="destructive">Banned</Badge>
  return <Badge variant="secondary">User</Badge>
}

export function AdminUsers({ users, stats, pagination }: Awaited<ReturnType<typeof listUsers>>) {
  return (
    <AdminLayout
      section="users"
      pagination={pagination}
      description="Manage registered accounts and see who invited each person."
      counts={{
        "Total users": pagination.total,
        Admins: stats.admins,
        Users: stats.users,
        Banned: stats.banned,
      }}
    >
      <Table
        label="Registered users"
        rows={users}
        columns={[
          { label: "Username", content: (user) => <ProfileLink username={user.username} /> },
          { label: "Email", content: (user) => user.email },
          { label: "Role", content: (user) => <RoleBadge role={user.role} /> },
          { label: "Invited by", content: (user) => <ProfileLink username={user.invitedBy} /> },
          {
            label: "Joined",
            content: (user) => <time dateTime={user.createdAt}>{formatDate(user.createdAt)}</time>,
          },
          {
            label: "Updated",
            content: (user) => <time dateTime={user.updatedAt}>{formatDate(user.updatedAt)}</time>,
          },
          {
            label: "Actions",
            align: "right",
            content: (user) =>
              user.role === ROLE.admin ? null : (
                <BanButton
                  userId={user.id}
                  username={user.username}
                  banned={user.role === ROLE.banned}
                />
              ),
          },
        ]}
      />
    </AdminLayout>
  )
}
