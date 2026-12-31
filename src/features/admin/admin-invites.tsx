import { IconKey } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { Table } from "@/components/ui/table"
import { formatDate } from "@/lib/formatting"
import type { listInvites } from "@/server/admin/invites"
import { CopyInvite, CreateInvite, DeleteInvite } from "./admin-actions"
import { AdminLayout, ProfileLink } from "./admin-layout"
import { GiftDialog } from "./gift-dialog"

export function AdminInvites({
  invites,
  unused,
  gifted,
  pagination,
}: Awaited<ReturnType<typeof listInvites>>) {
  return (
    <AdminLayout
      section="invites"
      pagination={pagination}
      description="Issue single-use invite codes and track their status."
      counts={{
        "Total invites": pagination.total,
        Available: unused,
        Used: pagination.total - unused,
        Gifted: gifted,
      }}
      actions={
        <div className="flex flex-wrap gap-2">
          <CreateInvite />
          <GiftDialog />
          <GiftDialog wave />
        </div>
      }
    >
      {invites.length === 0 ? (
        <EmptyState
          icon={IconKey}
          title="No invites yet"
          description="Create a code to invite someone to Lemon."
        />
      ) : (
        <Table
          label="Invite codes"
          rows={invites}
          columns={[
            {
              label: "Code",
              content: (invite) => (
                <div className="flex items-center gap-2">
                  <code className="min-w-0 break-all text-xs">{invite.code}</code>
                  <CopyInvite code={invite.code} />
                </div>
              ),
            },
            {
              label: "Status",
              content: (invite) => (
                <Badge variant={invite.usedAt ? "secondary" : "default"}>
                  {invite.usedAt ? "Used" : "Available"}
                </Badge>
              ),
            },
            {
              label: "Gifted to",
              content: (invite) => <ProfileLink username={invite.ownedByUsername} />,
            },
            {
              label: "Used by",
              content: (invite) => <ProfileLink username={invite.usedByUsername} />,
            },
            {
              label: "Created",
              content: (invite) => (
                <time dateTime={invite.createdAt}>{formatDate(invite.createdAt)}</time>
              ),
            },
            {
              label: "Actions",
              align: "right",
              content: (invite) =>
                invite.usedAt ? null : <DeleteInvite id={invite.id} code={invite.code} />,
            },
          ]}
        />
      )}
    </AdminLayout>
  )
}
