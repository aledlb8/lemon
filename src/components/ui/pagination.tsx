import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import Link from "next/link"
import type { PageInfo } from "@/lib/contracts"
import { Button } from "./button"

export function Pagination({ basePath, pagination }: { basePath: string; pagination: PageInfo }) {
  const { page, pageSize, total } = pagination
  if (total <= pageSize) return null
  const pages = Math.ceil(total / pageSize)
  const href = (target: number) =>
    target === 1 ? basePath : `${basePath}${basePath.includes("?") ? "&" : "?"}page=${target}`
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-4">
      {page > 1 && (
        <Button variant="outline" asChild>
          <Link prefetch={false} href={href(page - 1)}>
            <IconChevronLeft /> Previous
          </Link>
        </Button>
      )}
      <span className="text-muted-foreground text-sm">
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Button variant="outline" asChild>
          <Link prefetch={false} href={href(page + 1)}>
            Next <IconChevronRight />
          </Link>
        </Button>
      )}
    </nav>
  )
}
