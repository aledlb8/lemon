"use client"

import {
  IconArrowRight,
  IconArrowsSort,
  IconChevronDown,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { isTextInput } from "@/hooks/use-file-input"
import { type LibraryQuery, libraryHref, SEARCH_LENGTH } from "@/lib/library"
import { cn } from "@/lib/utils"

export function LibrarySearch({ query }: { query: LibraryQuery }) {
  const router = useRouter()
  const field = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(query.q)
  useEffect(() => {
    function focus(event: KeyboardEvent) {
      if (
        isTextInput(event.target) ||
        document.querySelector('[role="dialog"],[role="alertdialog"],[role="menu"]')
      )
        return
      if (event.key !== "/" && !(event.key === "k" && (event.ctrlKey || event.metaKey))) return
      event.preventDefault()
      field.current?.focus()
      field.current?.select()
    }
    window.addEventListener("keydown", focus)
    return () => window.removeEventListener("keydown", focus)
  }, [])
  function search(value: string) {
    router.push(libraryHref({ ...query, q: value }), { scroll: false })
  }

  return (
    <search>
      <form
        className="bg-muted/65 focus-within:ring-ring flex h-11 w-full items-center gap-2 rounded-xl border border-transparent px-3 focus-within:ring-2 md:max-w-lg"
        onSubmit={(e) => {
          e.preventDefault()
          search(text)
        }}
      >
        <IconSearch className="text-muted-foreground size-[19px] shrink-0" />
        <input
          ref={field}
          className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-base outline-none focus-visible:outline-none sm:text-sm"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={SEARCH_LENGTH}
          aria-label="Search files, tags and notes"
          placeholder="Search files, tags and notes"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setText("")
              if (query.q) search("")
              field.current?.blur()
            }
          }}
        />
        {text !== query.q ? (
          <Button type="submit" variant="ghost" aria-label="Search" size="icon" className="-mr-2">
            <IconArrowRight />
          </Button>
        ) : text ? (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2"
            aria-label="Clear search"
            onClick={() => search("")}
          >
            <IconX />
          </Button>
        ) : (
          <kbd className="bg-card text-muted-foreground hidden rounded-md border px-2 py-0.5 font-mono text-xs sm:block">
            /
          </kbd>
        )}
      </form>
    </search>
  )
}

const kinds = { all: "All types", image: "Images", video: "Videos", file: "Other" } as const

export function LibraryFilters({ query }: { query: LibraryQuery }) {
  const router = useRouter()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav
        aria-label="File type"
        className="bg-muted grid w-full grid-cols-4 items-center gap-0.5 rounded-xl p-1 sm:w-auto"
      >
        {(Object.keys(kinds) as LibraryQuery["kind"][]).map((key) => (
          <Link
            key={key}
            href={libraryHref({ ...query, kind: key })}
            prefetch={false}
            scroll={false}
            aria-current={query.kind === key ? "page" : undefined}
            className={cn(
              "min-w-0 rounded-[.55rem] px-1.5 py-2 text-center text-[.8125rem] font-medium whitespace-nowrap transition-colors sm:px-2.5",
              query.kind === key
                ? "bg-card shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {kinds[key]}
          </Link>
        ))}
      </nav>
      <div className="grid w-full grid-cols-[1fr_1.15fr] items-center gap-2 sm:flex sm:w-auto sm:gap-3">
        <label className="relative">
          <select
            className="h-10 w-full appearance-none rounded-lg sm:h-9 sm:w-auto border bg-card pr-8 pl-3 text-[.825rem] font-medium"
            aria-label="Filter by visibility"
            value={query.visibility}
            onChange={(event) =>
              router.push(
                libraryHref({
                  ...query,
                  visibility: event.target.value as LibraryQuery["visibility"],
                }),
                { scroll: false },
              )
            }
          >
            <option value="all">All visibility</option>
            <option value="private">Private</option>
            <option value="public">Public</option>
          </select>
          <IconChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2" />
        </label>
        <label className="relative">
          <IconArrowsSort className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <select
            className="h-10 w-full appearance-none rounded-lg sm:h-9 sm:w-auto border bg-card pr-7 pl-8 text-[.825rem] font-medium"
            aria-label="Sort files"
            value={query.sort}
            onChange={(event) =>
              router.push(
                libraryHref({ ...query, sort: event.target.value as LibraryQuery["sort"] }),
                { scroll: false },
              )
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
            <option value="size">Largest first</option>
          </select>
          <IconChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2" />
        </label>
      </div>
    </div>
  )
}
