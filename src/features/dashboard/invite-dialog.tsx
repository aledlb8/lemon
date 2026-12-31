"use client"

import { IconCheck, IconCopy, IconGift } from "@tabler/icons-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import type { InviteItem, PageInfo } from "@/lib/contracts"

type InvitePage = { invites: InviteItem[]; pagination: PageInfo }

function InviteCodes({ initial }: { initial: InvitePage }) {
  const { copy, copiedId } = useCopyToClipboard()
  const { pending, run } = useMutation()
  const [data, setData] = useState(initial)
  const { page, pageSize, total } = data.pagination

  function load(target: number) {
    run(
      async () => {
        setData(await request<InvitePage>(`/api/user/invites?page=${target}`, "GET"))
      },
      { refresh: false },
    )
  }

  return (
    <>
      <ul className="grid max-h-80 min-w-0 gap-2 overflow-y-auto">
        {data.invites.map((invite) => (
          <li
            key={invite.id}
            className="bg-muted/50 flex items-center justify-between gap-2 rounded-lg border p-2"
          >
            <code className="break-all text-sm">{invite.code}</code>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Copy invite"
              onClick={() => copy(invite.code, invite.id)}
            >
              {copiedId === invite.id ? <IconCheck /> : <IconCopy />}
            </Button>
          </li>
        ))}
      </ul>
      {total > pageSize && (
        <div className="flex justify-between">
          <Button variant="outline" disabled={pending || page === 1} onClick={() => load(page - 1)}>
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={pending || page * pageSize >= total}
            onClick={() => load(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  )
}

export function InviteDialog(props: InvitePage) {
  const count = props.pagination.total
  return (
    <Dialog
      title="Your invite codes"
      description="Each code can be used once."
      trigger={
        <Button variant="ghost" className="px-3">
          <IconGift /> {count} invite{count === 1 ? "" : "s"}
        </Button>
      }
    >
      <InviteCodes initial={props} />
    </Dialog>
  )
}
