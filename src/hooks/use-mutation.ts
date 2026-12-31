"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/lib/client"

export function useMutation() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<void>, options: { refresh?: boolean } = {}) {
    if (pending) return
    startTransition(async () => {
      try {
        await action()
        if (options.refresh !== false) startTransition(() => router.refresh())
      } catch (error) {
        toast.error(errorMessage(error))
      }
    })
  }

  return { pending, run }
}
