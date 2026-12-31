"use client"

import { type FormEvent, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FormInput } from "@/components/ui/form-input"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import { type LibraryItem, NOTE_LENGTH, parseTags, TAG_LENGTH, TAG_LIMIT } from "@/lib/library"

export function FileDetails({ item, close }: { item: LibraryItem; close: () => void }) {
  const [note, setNote] = useState(item.note)
  const [value, setValue] = useState(item.tags.join(", "))
  const tags = parseTags(value)
  const { pending, run } = useMutation()
  const invalid = tags.length > TAG_LIMIT || tags.some((tag) => tag.length > TAG_LENGTH)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (invalid) return
    run(async () => {
      await request("/api/media", "PATCH", { action: "details", id: item.id, note, tags })
      toast.success("Notes and tags saved.")
      close()
    })
  }
  return (
    <Dialog
      title="Notes & tags"
      description={`Only you can search and read these details for ${item.originalName}.`}
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <form method="post" className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-sm font-medium">
          Private note
          <textarea
            className="bg-card border-input placeholder:text-muted-foreground resize-y rounded-lg border px-3 py-2 text-base font-normal sm:text-sm"
            placeholder="What do you want to remember?"
            rows={4}
            maxLength={NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <FormInput
          label="Tags"
          name="tags"
          value={value}
          placeholder="travel, inspiration, italy"
          aria-invalid={invalid}
          hint={`Separate tags with commas. Up to ${TAG_LIMIT} tags of ${TAG_LENGTH} characters each.`}
          onChange={(e) => setValue(e.target.value)}
        />
        {invalid && (
          <p role="alert" className="text-destructive text-sm">
            Use fewer or shorter tags.
          </p>
        )}
        {!!tags.length && (
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, TAG_LIMIT).map((tag) => (
              <span key={tag} className="bg-muted rounded-lg px-2.5 py-1 text-xs wrap-anywhere">
                #{tag}
              </span>
            ))}
          </div>
        )}
        <Button type="submit" className="justify-self-end" disabled={pending || invalid}>
          Save details
        </Button>
      </form>
    </Dialog>
  )
}
