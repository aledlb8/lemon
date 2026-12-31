"use client"

import { IconBan, IconCheck, IconCopy, IconPlus, IconTrash } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"

export function BanButton({
  userId,
  username,
  banned,
}: {
  userId: string
  username: string
  banned: boolean
}) {
  const { pending, run } = useMutation()
  const action = banned ? "Unban" : "Ban"
  function changeBan() {
    run(async () => {
      const { message } = await request<{ message: string }>(
        `/api/admin/users/${userId}/ban`,
        "POST",
        { banned: !banned },
      )
      toast.success(message)
    })
  }
  return (
    <ConfirmDialog
      title={`${action} @${username}?`}
      accept={`${action} user`}
      destructive={!banned}
      onConfirm={changeBan}
      description={
        banned
          ? "This account will be able to sign in and upload again."
          : "This signs the user out and blocks future sign-ins and uploads."
      }
    >
      <Button size="sm" variant={banned ? "outline" : "destructive"} disabled={pending}>
        <IconBan /> {action} user
      </Button>
    </ConfirmDialog>
  )
}

export function CopyInvite({ code }: { code: string }) {
  const { copy, copiedId } = useCopyToClipboard()
  return (
    <Button size="icon" variant="ghost" aria-label="Copy code" onClick={() => copy(code)}>
      {copiedId ? <IconCheck /> : <IconCopy />}
    </Button>
  )
}

export function CreateInvite() {
  const { pending, run } = useMutation()
  const router = useRouter()
  return (
    <Button
      disabled={pending}
      onClick={() =>
        run(async () => {
          await request("/api/admin/invites", "POST")
          toast.success("Invite created.")
          router.replace("/admin/invites")
        })
      }
    >
      <IconPlus /> Create invite
    </Button>
  )
}

export function DeleteInvite({ id, code }: { id: string; code: string }) {
  const { pending, run } = useMutation()
  return (
    <ConfirmDialog
      title="Delete invite?"
      description={`The code ${code} will stop working immediately.`}
      accept="Delete invite"
      destructive
      onConfirm={() =>
        run(async () => {
          await request(`/api/admin/invites/${id}`, "DELETE")
          toast.success("Invite deleted.")
        })
      }
    >
      <Button size="icon" variant="ghost" aria-label="Delete invite" disabled={pending}>
        <IconTrash />
      </Button>
    </ConfirmDialog>
  )
}
