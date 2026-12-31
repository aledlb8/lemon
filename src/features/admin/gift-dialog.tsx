"use client"

import { IconGift, IconUsers } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FormInput } from "@/components/ui/form-input"
import { useMutation } from "@/hooks/use-mutation"
import { formValues, request } from "@/lib/client"

export function GiftDialog({ wave = false }: { wave?: boolean }) {
  const router = useRouter()
  const { pending, run } = useMutation()
  const [open, setOpen] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    const { username, count } = formValues(event)
    run(async () => {
      const path = wave ? "/api/admin/invites/wave" : "/api/admin/invites/gift"
      const { message } = await request<{ message: string }>(path, "POST", {
        username,
        count: Number(count),
      })
      toast.success(message)
      setOpen(false)
      router.replace("/admin/invites")
    })
  }
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline">
          {wave ? (
            <>
              <IconUsers /> Invite wave
            </>
          ) : (
            <>
              <IconGift /> Gift to user
            </>
          )}
        </Button>
      }
      title={wave ? "Gift invites to all users" : "Gift invites to a user"}
      description={
        wave
          ? "Every active account except yours will receive the chosen number of invites."
          : "Give a registered user codes to share with others."
      }
    >
      <form method="post" className="grid gap-4" onSubmit={submit}>
        {!wave && (
          <FormInput
            name="username"
            label="Username"
            minLength={3}
            maxLength={20}
            autoComplete="off"
            required
          />
        )}
        <FormInput
          name="count"
          label="Invites per user"
          type="number"
          min={1}
          max={wave ? 5 : 10}
          defaultValue={1}
          step={1}
          required
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : wave ? "Send wave" : "Gift invites"}
        </Button>
      </form>
    </Dialog>
  )
}
