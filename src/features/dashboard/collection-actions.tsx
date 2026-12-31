"use client"

import {
  IconArrowUpRight,
  IconCheck,
  IconCopy,
  IconEdit,
  IconLink,
  IconLinkOff,
  IconShare,
  IconTrash,
} from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request } from "@/lib/client"
import type { CollectionSummary } from "@/lib/library"
import { CollectionForm } from "./collection-form"

type Props = { collection: CollectionSummary; origin: string; sharedCount: number }

function Sharing({ collection, origin, sharedCount }: Props) {
  const { pending, run } = useMutation()
  const { copy, copiedId } = useCopyToClipboard()
  const url = collection.shareToken ? `${origin}/c/${collection.shareToken}` : null
  const hidden = Math.max(0, collection.count - sharedCount)
  function change(enabled: boolean) {
    run(async () => {
      await request(`/api/collections/${collection.id}`, "PATCH", { action: "share", enabled })
      toast.success(enabled ? "Collection link created." : "Collection link disabled.")
    })
  }
  return (
    <Dialog
      title="Share collection"
      description="Anyone with the link can see the name, description and public files. Changes appear here automatically."
      trigger={
        <Button
          variant={url ? "default" : "outline"}
          className="max-sm:gap-1.5 max-sm:px-2.5 max-sm:text-[.8125rem]"
        >
          <IconShare />
          {url ? "Manage link" : "Share"}
        </Button>
      }
    >
      <div className="bg-muted grid gap-1 rounded-xl p-4">
        <p className="font-semibold wrap-anywhere">{collection.name}</p>
        <p className="text-muted-foreground text-sm">
          {sharedCount} public · {hidden} private {hidden === 1 ? "file" : "files"} hidden
        </p>
      </div>
      {url ? (
        <div className="grid gap-3">
          <Input
            readOnly
            aria-label="Collection link"
            value={url}
            onFocus={(e) => e.target.select()}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="lemon" className="flex-1" onClick={() => copy(url)}>
              {copiedId ? <IconCheck /> : <IconCopy />} Copy link
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <a href={url} target="_blank" rel="noreferrer">
                <IconArrowUpRight /> Preview
              </a>
            </Button>
          </div>
          <p className="text-muted-foreground pt-3 text-xs">
            Disabling this link leaves public files available on your profile and through their
            individual links.
          </p>
          <ConfirmDialog
            title="Disable this link?"
            description="The old link will stop working. You can create a different link later."
            accept="Disable link"
            destructive
            onConfirm={() => change(false)}
          >
            <Button variant="destructive" disabled={pending}>
              <IconLinkOff /> Disable link
            </Button>
          </ConfirmDialog>
        </div>
      ) : (
        <>
          {!sharedCount && (
            <p className="text-muted-foreground text-sm">
              Add a public file to create a share link.
            </p>
          )}
          <Button disabled={pending || !sharedCount} onClick={() => change(true)}>
            <IconLink />
            Create link
          </Button>
        </>
      )}
    </Dialog>
  )
}

export function CollectionActions(props: Props) {
  const { collection } = props
  const [editing, setEditing] = useState(false)
  const { pending, run } = useMutation()
  const router = useRouter()
  function remove() {
    run(
      async () => {
        await request(`/api/collections/${collection.id}`, "DELETE")
        toast.success("Collection deleted. All files kept.")
        setEditing(false)
        router.replace("/dashboard")
      },
      { refresh: false },
    )
  }
  return (
    <>
      <Dialog
        open={editing}
        onOpenChange={setEditing}
        title="Edit collection"
        description={
          collection.shareToken
            ? "Anyone with the link can see these details."
            : "Sharing is off for this collection."
        }
        trigger={
          <Button
            variant="outline"
            size="icon"
            title="Edit collection"
            aria-label="Edit collection"
          >
            <IconEdit />
          </Button>
        }
      >
        <CollectionForm current={collection} onComplete={() => setEditing(false)} />
        <ConfirmDialog
          title="Delete collection?"
          description="The collection and its share link will be removed. All your files will stay in the library."
          accept="Delete collection"
          destructive
          onConfirm={remove}
        >
          <Button variant="destructive" disabled={pending}>
            <IconTrash /> Delete collection
          </Button>
        </ConfirmDialog>
      </Dialog>
      <Sharing {...props} />
    </>
  )
}
