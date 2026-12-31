"use client"

import {
  IconArrowUpRight,
  IconDeviceDesktop,
  IconEye,
  IconFolderFilled,
  IconKey,
  IconLayoutGrid,
  IconLink,
  IconLock,
  IconMenu2,
  IconStar,
  IconUser,
  IconUsers,
} from "@tabler/icons-react"
import Link from "next/link"
import { useState } from "react"
import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import {
  type Account,
  type InviteItem,
  type MediaStats,
  type PageInfo,
  ROLE,
} from "@/lib/contracts"
import {
  COLLECTION_COLORS,
  type CollectionSummary,
  type LibraryQuery,
  libraryHref,
} from "@/lib/library"
import { cn } from "@/lib/utils"
import { NewCollection } from "./collection-form"
import { InviteDialog } from "./invite-dialog"
import { SignOut } from "./navigation"
import { UploadSettings } from "./upload-settings"

type NavProps = {
  user: Account
  stats: MediaStats
  origin: string
  collections: CollectionSummary[]
  query: LibraryQuery
  invitations: { invites: InviteItem[]; pagination: PageInfo }
}

const navItem =
  "flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
const activeStyle = (selected: boolean) =>
  cn(
    navItem,
    selected
      ? "bg-highlight text-foreground font-semibold"
      : "text-muted-foreground hover:bg-muted hover:text-foreground",
  )

function Links({
  user,
  stats,
  origin,
  collections,
  query,
  invitations,
  close,
}: NavProps & { close?: () => void }) {
  const destinations = [
    {
      label: "All files",
      icon: IconLayoutGrid,
      href: libraryHref(),
      count: stats.total,
      active: !query.starred && query.visibility === "all",
    },
    {
      label: "Starred",
      icon: IconStar,
      href: libraryHref({ starred: true }),
      count: stats.favoriteCount,
      active: query.starred,
    },
    {
      label: "Private",
      icon: IconLock,
      href: libraryHref({ visibility: "private" }),
      count: stats.total - stats.publicCount,
      active: !query.starred && query.visibility === "private",
    },
    {
      label: "Public",
      icon: IconEye,
      href: libraryHref({ visibility: "public" }),
      count: stats.publicCount,
      active: !query.starred && query.visibility === "public",
    },
  ]
  return (
    <>
      <nav className="grid gap-1" aria-label="Library">
        {destinations.map(({ label, icon: Icon, count, href, active }) => (
          <Link
            key={label}
            href={href}
            onClick={close}
            prefetch={false}
            aria-current={!query.collection && active ? "page" : undefined}
            className={activeStyle(!query.collection && active)}
          >
            <Icon className="size-[18px]" />
            {label}
            <span aria-hidden="true" className="text-muted-foreground ml-auto text-xs tabular-nums">
              {count}
            </span>
          </Link>
        ))}
      </nav>
      <nav className="mt-6 grid gap-1 border-t pt-4" aria-label="Collections">
        <div className="mb-1 flex items-center justify-between pl-3">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Collections
          </h2>
          <NewCollection onCreated={close} />
        </div>
        {!collections.length && (
          <p className="text-muted-foreground px-3 text-[.825rem] leading-relaxed">
            Use the plus to group files and share them with one link.
          </p>
        )}
        {collections.map((item) => (
          <Link
            key={item.id}
            href={libraryHref({ collection: item.id })}
            onClick={close}
            title={item.name}
            prefetch={false}
            aria-current={query.collection === item.id ? "page" : undefined}
            className={activeStyle(query.collection === item.id)}
          >
            <IconFolderFilled
              color={COLLECTION_COLORS[item.color]}
              className="size-5 shrink-0 drop-shadow-xs"
            />
            <span className="truncate">{item.name}</span>
            {item.shareToken && <IconLink aria-label="Shared" className="size-3.5 shrink-0" />}
            <span aria-hidden="true" className="text-muted-foreground ml-auto text-xs tabular-nums">
              {item.count}
            </span>
          </Link>
        ))}
      </nav>
      <div className="grow basis-10" />
      <nav
        aria-label="Account"
        className="grid gap-1 border-t pt-4 [&_a]:justify-start [&_button]:justify-start"
      >
        <Dialog
          title="Upload settings"
          description="Connect ShareX and choose the default visibility for new uploads."
          className="max-w-3xl"
          trigger={
            <Button variant="ghost" className="px-3">
              <IconDeviceDesktop />
              ShareX settings
            </Button>
          }
        >
          <UploadSettings
            key={user.id}
            origin={origin}
            visibility={user.defaultVisibility}
            hasKey={user.hasUploadKey}
          />
        </Dialog>
        <Button variant="ghost" asChild className="px-3">
          <Link href={`/u/${user.username}`} prefetch={false}>
            <IconUser />
            My profile
            <IconArrowUpRight className="text-muted-foreground ml-auto" />
          </Link>
        </Button>
        {invitations.pagination.total > 0 && <InviteDialog {...invitations} />}
        {user.role === ROLE.admin && (
          <div className="flex flex-wrap items-center gap-0.5">
            <Button variant="ghost" asChild className="px-3">
              <Link href="/admin/users" prefetch={false}>
                <IconUsers /> Users
              </Link>
            </Button>
            <Button variant="ghost" asChild className="px-3">
              <Link href="/admin/invites" prefetch={false}>
                <IconKey /> Invites
              </Link>
            </Button>
          </div>
        )}
        <div className="mt-1 flex items-center justify-between">
          <SignOut />
          <ThemeToggle className="px-2.5" />
        </div>
      </nav>
    </>
  )
}

export function DesktopNav(props: NavProps) {
  return (
    <aside className="sticky top-0 hidden h-dvh min-w-0 flex-col overflow-y-auto px-4 pt-5 pb-4 lg:flex">
      <Brand className="mb-9 ml-2" href="/dashboard" />
      <Links {...props} />
    </aside>
  )
}

export function MobileNav(props: NavProps) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      title="Library menu"
      description={`Signed in as @${props.user.username}`}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          size="icon"
          variant="ghost"
          aria-label="Open library menu"
          className="-ml-1 lg:hidden"
        >
          <IconMenu2 className="size-5" />
        </Button>
      }
    >
      <div className="flex min-w-0 flex-col">
        <Links {...props} close={() => setOpen(false)} />
      </div>
    </Dialog>
  )
}
