"use client"

import { IconWand } from "@tabler/icons-react"
import Link from "next/link"
import { useState } from "react"
import { LemonMark } from "@/components/brand"
import { Button } from "@/components/ui/button"
import type { Account, InviteItem, MediaStats, PageInfo } from "@/lib/contracts"
import {
  type CollectionSummary,
  type LibraryItem,
  type LibraryQuery,
  libraryHref,
} from "@/lib/library"
import { AccountDialog } from "./account-dialog"
import { LibrarySearch } from "./library-filters"
import { LibraryGrid } from "./library-grid"
import { DesktopNav, MobileNav } from "./library-nav"
import { WebUpload } from "./web-upload"

type DashboardProps = {
  user: Account
  origin: string
  stats: MediaStats
  media: LibraryItem[]
  pagination: PageInfo
  invitations: { invites: InviteItem[]; pagination: PageInfo }
  collections: CollectionSummary[]
  sharedCount: number
  query: LibraryQuery
}

export function Dashboard(props: DashboardProps) {
  const { user, stats, origin, collections, query, invitations, pagination } = props
  const [upload, setUpload] = useState(false)
  const nav = { user, stats, origin, collections, query, invitations }
  const collection = collections.find((item) => item.id === query.collection)
  return (
    <div className="mx-auto grid max-w-[112rem] grid-cols-[minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <DesktopNav {...nav} />
      <div className="bg-card min-h-dvh min-w-0 lg:border-l">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6 md:flex-nowrap md:gap-5 lg:gap-6 lg:px-8 lg:py-5 xl:px-10">
          <div className="flex items-center gap-1 lg:hidden">
            <MobileNav {...nav} />
            <Link href="/dashboard" aria-label="Lemon">
              <LemonMark className="size-8" />
            </Link>
          </div>
          <div className="order-last w-full min-w-0 md:order-none md:flex-1">
            <LibrarySearch key={query.q} query={query} />
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost" className="px-2 sm:px-3">
              <Link href="/studio" aria-label="Studio" title="Studio">
                <IconWand className="size-[18px]" />
                <span className="hidden sm:inline">Studio</span>
              </Link>
            </Button>
            <WebUpload
              defaultVisibility={user.defaultVisibility}
              collection={collection}
              open={upload}
              setOpen={setUpload}
            />
            <AccountDialog user={user} stats={stats} />
          </div>
        </header>
        <main className="@container flex min-w-0 flex-col gap-6 px-4 py-7 sm:px-6 lg:gap-7 lg:px-8 lg:py-9 xl:px-10">
          <LibraryGrid
            key={`${libraryHref(query)}:${pagination.page}`}
            {...props}
            collection={collection}
            upload={() => setUpload(true)}
          />
        </main>
      </div>
    </div>
  )
}
