"use client"

import { IconEdit, IconLock, IconSettings } from "@tabler/icons-react"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FormInput } from "@/components/ui/form-input"
import { useMutation } from "@/hooks/use-mutation"
import { formValues, request } from "@/lib/client"
import { type Account, type MediaStats, ROLE } from "@/lib/contracts"
import { formatDate, formatSize } from "@/lib/formatting"

function UsernameEditor({ username, onClose }: { username: string; onClose: () => void }) {
  const { pending, run } = useMutation()
  function submit(event: FormEvent<HTMLFormElement>) {
    const values = formValues(event)
    run(async () => {
      await request("/api/user/username", "POST", values)
      toast.success("Username updated.")
      onClose()
    })
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-3 rounded-lg border p-4">
      <FormInput
        label="New username"
        name="username"
        defaultValue={username}
        minLength={3}
        maxLength={20}
        autoComplete="username"
        required
        hint="Changing your username also changes your public profile link."
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          Save username
        </Button>
      </div>
    </form>
  )
}

function PasswordEditor({ onClose }: { onClose: () => void }) {
  const { pending, run } = useMutation()
  function submit(event: FormEvent<HTMLFormElement>) {
    const { currentPassword, nextPassword, confirm } = formValues(event)
    if (confirm !== nextPassword) {
      toast.error("The new passwords do not match.")
      return
    }
    run(async () => {
      await request("/api/user/password", "POST", { currentPassword, nextPassword })
      toast.success("Password updated. Other sessions have been signed out.")
      onClose()
    })
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-3 rounded-lg border p-4">
      <FormInput
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        maxLength={1024}
        required
      />
      <FormInput
        name="nextPassword"
        label="New password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        maxLength={128}
        hint="10–128 characters, including a letter and a number."
        required
      />
      <FormInput
        name="confirm"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        maxLength={128}
        required
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          Update password
        </Button>
      </div>
    </form>
  )
}

function Details({ values }: { values: Record<string, string | number> }) {
  return (
    <dl className="bg-card grid min-w-0 gap-4 rounded-xl border p-4 sm:grid-cols-2">
      {Object.entries(values).map(([label, value]) => (
        <div key={label} className="min-w-0 space-y-1">
          <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
          <dd className="wrap-anywhere text-sm font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function AccountDetails({ user, stats }: { user: Account; stats: MediaStats }) {
  const [edit, setEdit] = useState<"password" | "username" | null>(null)
  return (
    <>
      <Details
        values={{
          Email: user.email,
          Username: user.username,
          Role: user.role === ROLE.admin ? "Administrator" : "Standard user",
          "Default visibility": user.defaultVisibility,
          "Upload key": user.hasUploadKey ? "Configured" : "Not set",
          "User ID": user.id,
          "Member since": formatDate(user.createdAt),
          "Last updated": formatDate(user.updatedAt),
        }}
      />
      {edit === "username" ? (
        <UsernameEditor username={user.username} onClose={() => setEdit(null)} />
      ) : edit === "password" ? (
        <PasswordEditor onClose={() => setEdit(null)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEdit("username")}>
            <IconEdit /> Edit username
          </Button>
          <Button variant="outline" onClick={() => setEdit("password")}>
            <IconLock /> Change password
          </Button>
        </div>
      )}
      <section className="space-y-3">
        <h3 className="font-semibold">Account statistics</h3>
        <Details
          values={{
            "Total uploads": stats.total,
            "Storage used": formatSize(stats.totalSize),
            Visibility: `${stats.publicCount} public / ${stats.total - stats.publicCount} private`,
            "Media types": `${stats.imageCount} images / ${stats.videoCount} videos`,
            "Last upload": stats.lastUpload ? formatDate(stats.lastUpload) : "No uploads yet",
          }}
        />
      </section>
    </>
  )
}

export function AccountDialog({ user, stats }: { user: Account; stats: MediaStats }) {
  return (
    <Dialog
      className="max-w-2xl"
      title="Account overview"
      description="Manage your profile and password, and review your uploads."
      trigger={
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 min-h-7 max-w-full cursor-pointer break-all text-left text-sm font-medium underline-offset-4 hover:underline"
        >
          <IconSettings aria-hidden="true" className="size-4 shrink-0" /> {user.email}
        </button>
      }
    >
      <AccountDetails user={user} stats={stats} />
    </Dialog>
  )
}
