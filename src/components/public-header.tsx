import { IconLayoutGrid, IconWand } from "@tabler/icons-react"
import Link from "next/link"
import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

export function PublicHeader({
  signedIn,
  showStudio = true,
}: {
  signedIn: boolean
  showStudio?: boolean
}) {
  return (
    <header className="flex items-center justify-between gap-2 border-b py-5">
      <Brand
        href={signedIn ? "/dashboard" : "/"}
        className="max-sm:text-xl max-sm:[&_img]:size-8"
      />
      <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
        <ThemeToggle />
        {showStudio && (
          <Button asChild variant="ghost" className="px-2 sm:px-4">
            <Link href="/studio">
              <IconWand className="hidden sm:block" />
              Studio
            </Link>
          </Button>
        )}
        <Button asChild className="rounded-full px-3 sm:px-5" size="sm">
          {signedIn ? (
            <Link href="/dashboard">
              <IconLayoutGrid className="hidden sm:block" />
              Library
            </Link>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
        </Button>
      </nav>
    </header>
  )
}
