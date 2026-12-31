import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-content-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-semibold">Page unavailable</h1>
      <p className="text-muted-foreground">Check the link or sign in to access this page.</p>
      <Button asChild className="justify-self-center">
        <Link href="/">Back to Lemon</Link>
      </Button>
    </main>
  )
}
