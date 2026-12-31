import { IconFileOff } from "@tabler/icons-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function FileUnavailable() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-content-center justify-items-center gap-4 px-6 text-center">
      <IconFileOff className="text-muted-foreground size-12" aria-hidden="true" />
      <h1 className="text-3xl font-semibold">File unavailable</h1>
      <p className="text-muted-foreground text-balance">
        The original file may be missing or you may need access. Ask the owner to check the link or
        share a new copy.
      </p>
      <Button asChild>
        <Link href="/">Back to Lemon</Link>
      </Button>
    </main>
  )
}
