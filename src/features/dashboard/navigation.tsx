"use client"

import { IconLogout, IconRefresh } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"

export function SignOut() {
  const { pending, run } = useMutation()
  return (
    <Button
      variant="ghost"
      className="px-3 text-muted-foreground"
      disabled={pending}
      onClick={() =>
        run(
          async () => {
            await request("/api/auth/logout", "POST")
            window.location.replace("/login")
          },
          { refresh: false },
        )
      }
    >
      <IconLogout /> Sign out
    </Button>
  )
}

export function Refresh() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      className="max-sm:size-9"
      aria-label="Refresh"
      title="Refresh"
      size="icon"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <IconRefresh className={pending ? "motion-safe:animate-spin" : ""} />
    </Button>
  )
}
