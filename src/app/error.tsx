"use client"

import { Button } from "@/components/ui/button"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="grid min-h-screen place-content-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-semibold">We couldn’t load this page</h1>
      <p className="text-muted-foreground">Please try again in a moment.</p>
      <Button onClick={reset} className="justify-self-center">
        Try again
      </Button>
    </main>
  )
}
