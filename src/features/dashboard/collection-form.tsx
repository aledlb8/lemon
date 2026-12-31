"use client"

import { IconCheck, IconFolderFilled, IconLink, IconPlus } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FormInput } from "@/components/ui/form-input"
import { useMutation } from "@/hooks/use-mutation"
import { formValues, request } from "@/lib/client"
import {
  COLLECTION_COLORS,
  type CollectionColor,
  type CollectionSummary,
  libraryHref,
} from "@/lib/library"
import { cn } from "@/lib/utils"

type FormProps = {
  current?: CollectionSummary
  ids?: string[]
  onComplete: () => void
}

type CollectionResult = { collection: CollectionSummary }

export function CollectionForm({ current, ids, onComplete }: FormProps) {
  const [color, setColor] = useState<CollectionColor>(current?.color ?? "citron")
  const { pending, run } = useMutation()
  const router = useRouter()

  function submit(event: FormEvent<HTMLFormElement>) {
    const values = formValues(event)
    if (!String(values.name).trim()) return toast.error("Enter a name for the collection.")
    const input = { ...values, color }
    run(
      async () => {
        const result = current
          ? await request<CollectionResult>(`/api/collections/${current.id}`, "PATCH", {
              action: "edit",
              ...input,
            })
          : await request<CollectionResult>("/api/collections", "POST", { ...input, ids })
        toast.success(current ? "Collection updated." : "Collection created.")
        onComplete()
        if (!current) router.push(libraryHref({ collection: result.collection.id }))
      },
      { refresh: !!current },
    )
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <FormInput
        name="name"
        label="Name"
        required
        maxLength={60}
        autoComplete="off"
        placeholder="Weekend in the mountains"
        defaultValue={current?.name}
      />
      <label className="grid gap-1.5 text-sm font-medium">
        Description
        <textarea
          name="description"
          rows={3}
          maxLength={240}
          defaultValue={current?.description}
          placeholder="Add a little context (optional)"
          className="border-input placeholder:text-muted-foreground resize-y rounded-lg border bg-card px-3 py-2 text-base font-normal sm:text-sm"
        />
      </label>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Folder color</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(COLLECTION_COLORS) as CollectionColor[]).map((value) => (
            <button
              key={value}
              type="button"
              className={cn(
                "grid size-8 place-items-center rounded-full",
                color === value && "ring-foreground ring-offset-card ring-2 ring-offset-2",
              )}
              style={{ background: COLLECTION_COLORS[value] }}
              title={value}
              aria-label={value}
              aria-pressed={color === value}
              onClick={() => setColor(value)}
            >
              {color === value && <IconCheck className="text-ink size-4" />}
            </button>
          ))}
        </div>
      </fieldset>
      <Button disabled={pending} type="submit" className="mt-2 justify-self-end">
        {current ? "Save changes" : "Create collection"}
      </Button>
    </form>
  )
}

export function NewCollection({ onCreated }: { onCreated?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="New collection"
      description="Group files without changing who can see them. Sharing is off by default."
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label="New collection"
          title="New collection"
          className="size-8 sm:size-8"
        >
          <IconPlus />
        </Button>
      }
    >
      <CollectionForm
        onComplete={() => {
          setOpen(false)
          onCreated?.()
        }}
      />
    </Dialog>
  )
}

type AddProps = {
  ids: string[]
  collections: CollectionSummary[]
  onClose: (saved: boolean) => void
}

export function AddFiles({ ids, collections, onClose }: AddProps) {
  const [creating, setCreating] = useState(!collections.length)
  const [filter, setFilter] = useState("")
  const { pending, run } = useMutation()
  function add(item: CollectionSummary) {
    run(async () => {
      await request(`/api/collections/${item.id}`, "PATCH", { action: "add", ids })
      toast.success(`Added to ${item.name}.`)
      onClose(true)
    })
  }
  const choices = collections.filter((c) =>
    c.name.toLowerCase().includes(filter.trim().toLowerCase()),
  )
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose(false)
      }}
      title={creating ? "New collection" : "Add to collection"}
      description={`${ids.length} ${ids.length === 1 ? "file" : "files"} selected. ${creating ? "Sharing is off by default." : "Shared collections show public files immediately."}`}
    >
      {creating ? (
        <CollectionForm ids={ids} onComplete={() => onClose(true)} />
      ) : (
        <>
          {collections.length > 6 && (
            <FormInput
              name="filter"
              label="Find a collection"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          )}
          <ul className="grid max-h-[42dvh] gap-1 overflow-y-auto">
            {choices.map((item) => (
              <li key={item.id} className="min-w-0">
                <Button
                  className="w-full justify-start gap-3 px-2"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => add(item)}
                >
                  <IconFolderFilled color={COLLECTION_COLORS[item.color]} className="size-5" />
                  <span className="truncate">{item.name}</span>
                  {item.shareToken && <IconLink aria-label="Shared" />}
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                    {item.count}
                  </span>
                </Button>
              </li>
            ))}
            {!choices.length && (
              <li className="text-muted-foreground py-2 text-sm">No matching collections.</li>
            )}
          </ul>
          <Button variant="outline" onClick={() => setCreating(true)}>
            <IconPlus /> New collection
          </Button>
        </>
      )}
    </Dialog>
  )
}
