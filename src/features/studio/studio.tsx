"use client"

import { IconPhoto, IconPhotoPlus, IconShieldCheck } from "@tabler/icons-react"
import Link from "next/link"
import { useEffect, useReducer, useRef, useState } from "react"
import { toast } from "sonner"
import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { isTextInput, useFileInput } from "@/hooks/use-file-input"
import { errorMessage } from "@/lib/client"
import { IMAGE_TYPES } from "@/lib/media"
import { cn } from "@/lib/utils"
import {
  DEFAULT_FRAME,
  drawingReducer,
  EMPTY_DRAWING,
  INKS,
  layout,
  type Tool,
} from "./composition"
import { Exports } from "./exports"
import { FrameControls } from "./frame-controls"
import { ImagePicker } from "./image-picker"
import { type ImageDocument, openImage, type StudioSource } from "./image-source"
import { StudioCanvas } from "./studio-canvas"
import { ToolHint, Tools } from "./tools"

type Props = { source: StudioSource; initialTool: Tool; signedIn: boolean }

export function Studio({ source, initialTool, signedIn }: Props) {
  const [image, setImage] = useState<ImageDocument | null>(null)
  const [error, setError] = useState("")
  const [frame, setFrame] = useState(DEFAULT_FRAME)
  const [tool, setTool] = useState(initialTool)
  const [text, setText] = useState("")
  const [color, setColor] = useState<string>(INKS[0])
  const [{ marks, future }, dispatch] = useReducer(drawingReducer, EMPTY_DRAWING)
  const input = useRef<HTMLInputElement>(null)
  const starter = useRef(source)
  const version = useRef(0)
  const [next, setNext] = useState<File | StudioSource | null>(null)

  useEffect(() => {
    const id = ++version.current
    openImage(starter.current)
      .then((doc) => {
        if (version.current === id) setImage(doc)
      })
      .catch((error) => {
        if (version.current === id) setError(errorMessage(error))
      })
    return () => {
      version.current++
    }
  }, [])

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        isTextInput(event.target) ||
        !(event.ctrlKey || event.metaKey) ||
        document.querySelector('[role="dialog"],[role="alertdialog"]')
      )
        return
      const key = event.key.toLowerCase()
      if (key !== "z" && key !== "y") return
      event.preventDefault()
      dispatch({ type: key === "y" || event.shiftKey ? "redo" : "undo" })
    }
    window.addEventListener("keydown", keydown)
    return () => window.removeEventListener("keydown", keydown)
  }, [])

  async function replace(file: File | StudioSource) {
    const id = ++version.current
    try {
      const doc = await openImage(file)
      if (id !== version.current) return
      setError("")
      setImage(doc)
      setText("")
      dispatch({ type: "reset" })
    } catch (err) {
      if (id !== version.current) return
      if (!image) setError(errorMessage(err))
      else toast.error(errorMessage(err))
    }
  }

  function choose(files: (File | StudioSource)[]) {
    const file = files[0]
    if (!file) return
    if (files.length > 1) toast.info("Studio opens one image at a time.")
    if (marks.length) setNext(file)
    else void replace(file)
  }
  const dragging = useFileInput(choose)
  const size = image ? layout(image.canvas, frame) : null
  return (
    <div className="mx-auto max-w-[110rem] px-3 sm:px-7 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b py-3">
        <div className="flex items-center gap-3 max-[365px]:gap-1.5">
          <Brand
            href={signedIn ? "/dashboard" : "/"}
            className="text-[1.5rem] max-[365px]:text-[1.15rem] [&_img]:size-9 max-[365px]:[&_img]:size-7"
          />
          <span aria-hidden="true" className="text-input text-2xl font-light">
            /
          </span>
          <h1 className="text-lg font-semibold tracking-tight">Studio</h1>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="px-2 sm:px-4">
            {signedIn ? <Link href="/dashboard">Library</Link> : <Link href="/login">Sign in</Link>}
          </Button>
        </div>
      </header>
      <main className="pb-5">
        <div className="flex items-center justify-between gap-2 py-4 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
            <Button
              variant="outline"
              title="Open image"
              aria-label="Open image"
              onClick={() => input.current?.click()}
              className="px-2.5 sm:px-4"
            >
              <IconPhotoPlus />
              <span className={signedIn ? "hidden min-[390px]:inline" : undefined}>
                Open<span className="hidden sm:inline"> image</span>
              </span>
            </Button>
            {signedIn && <ImagePicker onPick={(item) => choose([item])} />}
            <input
              type="file"
              ref={input}
              aria-label="Choose an image"
              accept={IMAGE_TYPES.join(",")}
              hidden
              onChange={(e) => {
                choose(Array.from(e.target.files ?? []))
                e.target.value = ""
              }}
            />
            <span
              className="text-muted-foreground hidden min-w-0 truncate text-sm md:block"
              title={image?.name}
            >
              {image?.name}
            </span>
          </div>
          <Exports image={image} frame={frame} marks={marks} signedIn={signedIn} />
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:gap-6">
          <section
            aria-label="Canvas"
            className={cn(
              "relative flex min-w-0 flex-col items-stretch gap-3 rounded-2xl border bg-[radial-gradient(var(--border)_1px,transparent_1.2px)] bg-[size:16px_16px] p-2 sm:gap-4 sm:p-4 lg:min-h-[clamp(28rem,100dvh-10.5rem,54rem)]",
              dragging && "border-ring",
            )}
          >
            <Tools
              tool={tool}
              setTool={setTool}
              color={color}
              setColor={setColor}
              text={text}
              setText={setText}
              undo={() => dispatch({ type: "undo" })}
              redo={() => dispatch({ type: "redo" })}
              hasPrevious={!!marks.length}
              hasNext={!!future.length}
            />
            <div className="mx-1 grid min-h-[clamp(14rem,38dvh,24rem)] grow place-items-center [container-type:size] sm:mx-2 md:min-h-[24rem] lg:min-h-[16rem]">
              {image ? (
                <StudioCanvas
                  key={tool}
                  source={image.canvas}
                  frame={frame}
                  marks={marks}
                  color={color}
                  tool={tool}
                  text={text}
                  commit={(mark) => dispatch({ type: "add", mark })}
                />
              ) : (
                <p role="status" className="text-muted-foreground text-center text-sm">
                  {error || "Loading image…"}
                </p>
              )}
            </div>
            <div className="bg-background/95 mx-auto w-fit rounded-lg p-1.5">
              <ToolHint tool={tool} sample={!!image?.sample} />
            </div>
            {dragging && (
              <div className="bg-background/95 pointer-events-none absolute inset-1 z-10 grid place-content-center justify-items-center gap-2 rounded-xl border-2 border-dashed border-ring font-semibold">
                <IconPhoto className="size-8" />
                Drop to open in Studio
              </div>
            )}
          </section>
          <div className="grid min-w-0 content-start gap-2.5">
            <FrameControls frame={frame} onChange={setFrame} />
            <div className="text-muted-foreground space-y-1.5 px-2 text-[.8125rem]">
              {size && (
                <p className="flex items-center justify-between">
                  <span>PNG export</span>
                  <span className="font-mono text-xs">
                    {size.width} × {size.height} px
                  </span>
                </p>
              )}
              <p className="flex gap-2 leading-5 text-pretty">
                <IconShieldCheck className="mt-0.5 size-4.5 shrink-0" />
                {signedIn
                  ? "Edit locally or save a private PNG to your library."
                  : "Edits stay in this browser. Download a PNG to keep them."}
              </p>
            </div>
          </div>
        </div>
      </main>
      {next && (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setNext(null)
          }}
          title="Replace this image?"
          description="Opening a new image clears your annotations. Download a copy first if you want to keep them."
          accept="Replace image"
          onConfirm={() => replace(next)}
        />
      )}
    </div>
  )
}
