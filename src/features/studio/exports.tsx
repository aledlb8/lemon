"use client"

import { IconCopy, IconDownload, IconLock } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { errorMessage, uploadFile } from "@/lib/client"
import { MAX_FILE_SIZE } from "@/lib/media"
import type { Frame, Mark } from "./composition"
import { type ImageDocument, outputName } from "./image-source"
import { exportPNG } from "./render"

type Props = { image: ImageDocument | null; frame: Frame; marks: Mark[]; signedIn: boolean }
type Action = "download" | "copy" | "save"

export function Exports({ image, frame, marks, signedIn }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState<Action | null>(null)
  const disabled = !image || !!busy

  async function run(action: Action) {
    if (!image || busy) return
    setBusy(action)
    try {
      const name = outputName(image.name)
      const output = () => exportPNG(image.canvas, frame, marks)
      if (action === "copy") {
        if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined")
          throw new Error("Copy isn’t available here. Download the PNG instead.")
        // Begin the clipboard write during the click, including on Safari.
        await navigator.clipboard.write([new ClipboardItem({ "image/png": output() })])
        toast.success("Image copied.")
      } else if (action === "download") {
        const url = URL.createObjectURL(await output())
        const a = document.createElement("a")
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      } else {
        const blob = await output()
        if (blob.size > MAX_FILE_SIZE)
          throw new Error("This PNG is over 4.5 MB. Download it to keep the full image.")
        const saved = await uploadFile(new File([blob], name, { type: "image/png" }), "private")
        router.refresh()
        toast.success("Private copy saved to your library.", {
          action: { label: "View", onClick: () => router.push(`/file/${saved.id}`) },
        })
      }
    } catch (error) {
      toast.error(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Allow clipboard access or download the PNG."
          : errorMessage(error),
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {signedIn && (
        <Button
          disabled={disabled}
          onClick={() => run("save")}
          variant="outline"
          title="Save private copy"
          aria-label="Save private copy"
          className="px-2.5 lg:px-4"
        >
          <IconLock />
          <span className="hidden lg:inline">
            {busy === "save" ? "Saving…" : "Save private copy"}
          </span>
        </Button>
      )}
      <Button
        disabled={disabled}
        onClick={() => run("copy")}
        variant="outline"
        className="px-2.5 sm:px-4"
        aria-label="Copy image"
        title="Copy image"
      >
        <IconCopy />
        <span className="hidden sm:inline">Copy</span>
      </Button>
      <Button
        disabled={disabled}
        variant="lemon"
        onClick={() => run("download")}
        aria-label="Download PNG"
        title="Download PNG"
        className="px-2.5 sm:px-4"
      >
        <IconDownload />
        <span>
          Download<span className="hidden sm:inline"> PNG</span>
        </span>
      </Button>
    </div>
  )
}
