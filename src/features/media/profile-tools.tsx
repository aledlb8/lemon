"use client"

import { IconCheck, IconCopy, IconEye, IconLock } from "@tabler/icons-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"

export function ProfileTools({ path, showPrivate }: { path: string; showPrivate: boolean }) {
  const { copy, copiedId } = useCopyToClipboard()
  return (
    <section
      aria-label="Profile visibility"
      className="bg-card flex flex-wrap items-center gap-3 rounded-xl border p-4"
    >
      <div className="mr-auto flex min-w-0 items-center gap-3">
        {showPrivate ? (
          <IconLock className="size-5 shrink-0" />
        ) : (
          <IconEye className="size-5 shrink-0" />
        )}
        <div>
          <p className="text-sm font-semibold">
            {showPrivate ? "Your view includes private files" : "Visitor preview"}
          </p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {showPrivate
              ? "Visitors can only see public files."
              : "These are the files anyone with the profile link can see."}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1 max-sm:[&>*]:px-1.5">
        <Button asChild size="sm" variant="outline">
          <Link prefetch={false} href={showPrivate ? `${path}?view=public` : path}>
            {showPrivate ? "View as visitor" : "Show all files"}
          </Link>
        </Button>
        <Button size="sm" onClick={() => copy(new URL(path, location.origin).href)}>
          {copiedId ? <IconCheck /> : <IconCopy className="max-[360px]:hidden" />}Copy profile link
        </Button>
      </div>
    </section>
  )
}
