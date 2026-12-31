"use client"

import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconKey,
} from "@tabler/icons-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMutation } from "@/hooks/use-mutation"
import { request, saveConfig } from "@/lib/client"
import { VISIBILITIES, type Visibility } from "@/lib/contracts"
import { type ShareXConfig, shareXConfig } from "@/lib/sharex"

function KeySettings({ origin, hasKey }: { origin: string; hasKey: boolean }) {
  const [key, setKey] = useState("")
  const { pending, run } = useMutation()
  const { copy, copiedId } = useCopyToClipboard()

  function generate(download: boolean) {
    run(async () => {
      if (download) {
        const config = await request<ShareXConfig>("/api/sharex-config", "POST")
        setKey(config.Headers["X-Upload-Key"])
        saveConfig(config)
      } else {
        const data = await request<{ uploadKey: string }>("/api/user/upload-key", "POST")
        setKey(data.uploadKey)
      }
      toast.success("New upload key generated.")
    })
  }

  const download = (
    <Button
      variant="outline"
      disabled={pending}
      className="flex-1"
      onClick={key ? () => saveConfig(shareXConfig(origin, key)) : undefined}
    >
      <IconDownload /> Download config
    </Button>
  )
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconKey className="size-5" /> ShareX upload key
        </CardTitle>
        <CardDescription>
          Import a configuration or copy the key into your uploader.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <ConfirmDialog
            title="Generate an upload key?"
            accept="Generate key"
            description="This replaces your current key. Update ShareX on every device that uses it."
            onConfirm={() => generate(false)}
          >
            <Button disabled={pending} className="flex-1">
              <IconKey /> {hasKey || key ? "Regenerate key" : "Generate key"}
            </Button>
          </ConfirmDialog>
          {key ? (
            download
          ) : (
            <ConfirmDialog
              title="Download a new configuration?"
              accept="Generate and download"
              description="This creates a new upload key and disables the previous one. Import the downloaded file into ShareX."
              onConfirm={() => generate(true)}
            >
              {download}
            </ConfirmDialog>
          )}
        </div>
        <div className="bg-muted/40 text-muted-foreground flex min-h-16 items-center justify-center gap-3 rounded-lg border border-dashed p-3 text-xs">
          {key ? (
            <>
              <code className="text-foreground min-w-0 break-all">{key}</code>
              <Button
                variant="outline"
                size="icon"
                aria-label="Copy upload key"
                onClick={() => copy(key)}
              >
                {copiedId ? <IconCheck /> : <IconCopy />}
              </Button>
            </>
          ) : (
            <p>New keys are displayed only until you close this dialog.</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function VisibilitySettings({ origin, visibility }: { origin: string; visibility: Visibility }) {
  const { pending, run } = useMutation()
  function change(defaultVisibility: Visibility) {
    if (visibility === defaultVisibility) return
    run(async () => {
      await request("/api/user/settings", "POST", { defaultVisibility })
      toast.success(`New uploads will be ${defaultVisibility}.`)
    })
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {visibility === "public" ? (
            <IconEye className="size-5" />
          ) : (
            <IconEyeOff className="size-5" />
          )}{" "}
          Default visibility
        </CardTitle>
        <CardDescription>New uploads will be {visibility} by default.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          {VISIBILITIES.map((value) => (
            <Button
              key={value}
              onClick={() => change(value)}
              aria-pressed={visibility === value}
              variant={visibility === value ? "default" : "outline"}
              className="flex-1 capitalize"
              disabled={pending}
            >
              {value === "public" ? <IconEye /> : <IconEyeOff />} {value}
            </Button>
          ))}
        </div>
        <dl className="bg-muted/40 text-muted-foreground grid min-h-16 grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-dashed p-3 text-xs">
          <dt>Endpoint</dt>
          <dd>
            <code className="text-foreground break-all">{origin}/api/upload</code>
          </dd>
          <dt>Header</dt>
          <dd>
            <code className="text-foreground break-all">X-Upload-Key</code>
          </dd>
        </dl>
      </CardContent>
    </Card>
  )
}

export function UploadSettings({
  origin,
  visibility,
  hasKey,
}: {
  origin: string
  visibility: Visibility
  hasKey: boolean
}) {
  return (
    <section aria-label="Upload settings" className="grid gap-6 lg:grid-cols-2">
      <KeySettings origin={origin} hasKey={hasKey} />
      <VisibilitySettings origin={origin} visibility={visibility} />
    </section>
  )
}
