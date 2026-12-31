import { IconLemon } from "@tabler/icons-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { SelfHostDialog } from "@/features/landing/self-host-dialog"
import { getSessionUser } from "@/server/auth/session"

export default async function HomePage() {
  if (await getSessionUser()) redirect("/dashboard")
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center gap-8 px-6 py-8 text-center">
      <section className="my-auto grid justify-items-center gap-7">
        <div className="bg-primary/10 text-primary grid size-16 place-items-center rounded-2xl">
          <IconLemon className="size-10" stroke={1.6} />
        </div>
        <div className="space-y-3">
          <h1 className="text-6xl font-bold tracking-tight">Lemon</h1>
          <p className="text-muted-foreground max-w-sm text-lg text-balance">
            Share files from ShareX and choose who can see each upload.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" size="lg" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button size="lg" asChild>
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </section>
      <SelfHostDialog />
    </main>
  )
}
