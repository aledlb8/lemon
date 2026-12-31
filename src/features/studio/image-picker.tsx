"use client"

import { IconChevronLeft, IconChevronRight, IconLayoutGrid, IconSearch } from "@tabler/icons-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MediaPreview } from "@/features/media/media-preview"
import { errorMessage, request } from "@/lib/client"
import type { MediaItem, PageInfo } from "@/lib/contracts"
import { SEARCH_LENGTH } from "@/lib/library"
import type { StudioSource } from "./image-source"

type Page = { media: MediaItem[]; pagination: PageInfo }
type Props = { onPick: (source: StudioSource) => void }

function Images({ onPick }: Props) {
  const [result, setResult] = useState<Page | null>(null)
  const [error, setError] = useState("")
  const [filter, setFilter] = useState({ page: 1, query: "" })
  const [input, setInput] = useState("")

  useEffect(() => {
    const params = new URLSearchParams({
      kind: "image",
      limit: "12",
      q: filter.query,
      page: String(filter.page),
    })
    const controller = new AbortController()
    request<Page>(`/api/media?${params}`, "GET", undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult(data)
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(errorMessage(err))
      })
    return () => controller.abort()
  }, [filter])

  function load(page: number, query = filter.query) {
    setResult(null)
    setError("")
    setFilter({ query, page })
  }

  return (
    <>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          load(1, input.trim())
        }}
      >
        <Input
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            if (!e.target.value && filter.query) load(1, "")
          }}
          placeholder="Search your images"
          aria-label="Search library images"
          maxLength={SEARCH_LENGTH}
        />
        <Button type="submit" aria-label="Search">
          <IconSearch />
        </Button>
      </form>
      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
          <Button size="sm" variant="outline" onClick={() => load(filter.page)}>
            Try again
          </Button>
        </div>
      ) : !result ? (
        <p role="status" className="text-muted-foreground py-8 text-center text-sm">
          Loading images…
        </p>
      ) : !result.media.length ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          {filter.query
            ? "No matching images."
            : "Your library has no images yet. Open a local image to get started."}
        </p>
      ) : (
        <>
          <div className="grid max-h-[50dvh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 md:grid-cols-4">
            {result.media.map((item, index) => (
              <button
                key={item.id}
                type="button"
                title={item.originalName}
                aria-label={`Edit ${item.originalName}`}
                className="group min-w-0 rounded-xl border bg-card p-1 hover:border-input"
                onClick={() =>
                  onPick({
                    src: `/api/media/${item.id}/preview`,
                    name: item.originalName,
                    sample: false,
                  })
                }
              >
                <span className="bg-muted block aspect-[4/3] overflow-hidden rounded-lg">
                  <MediaPreview item={item} mode="card" eager={index < 4} />
                </span>
                <span className="block truncate p-2 text-left text-xs font-medium">
                  {item.originalName}
                </span>
              </button>
            ))}
          </div>
          {result.pagination.total > result.pagination.pageSize && (
            <div className="flex items-center justify-center gap-4">
              <Button
                size="icon"
                variant="outline"
                aria-label="Previous images"
                disabled={result.pagination.page === 1}
                onClick={() => load(result.pagination.page - 1)}
              >
                <IconChevronLeft />
              </Button>
              <span className="text-sm">
                Page {result.pagination.page} of{" "}
                {Math.ceil(result.pagination.total / result.pagination.pageSize)}
              </span>
              <Button
                size="icon"
                variant="outline"
                aria-label="Next images"
                disabled={
                  result.pagination.page * result.pagination.pageSize >= result.pagination.total
                }
                onClick={() => load(result.pagination.page + 1)}
              >
                <IconChevronRight />
              </Button>
            </div>
          )}
        </>
      )}
    </>
  )
}

export function ImagePicker({ onPick }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Open from library"
      description="Pick an image to edit. Your original will stay unchanged."
      className="max-w-3xl"
      trigger={
        <Button
          variant="outline"
          aria-label="Open from library"
          title="Open from library"
          className="px-2.5 sm:px-3"
        >
          <IconLayoutGrid />
          <span className="hidden lg:block">From library</span>
        </Button>
      }
    >
      <Images
        onPick={(source) => {
          setOpen(false)
          onPick(source)
        }}
      />
    </Dialog>
  )
}
