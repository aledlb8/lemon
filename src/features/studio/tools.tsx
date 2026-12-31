import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowUpRight,
  IconCheck,
  IconCrop,
  IconNumber1Small,
  IconPencil,
  IconSquareFilled,
  IconTextSize,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { INKS, TOOLS, type Tool } from "./composition"

const controls = {
  frame: {
    icon: IconCrop,
    title: "Frame",
    hint: "Drop an image here, paste a screenshot, or try the sample.",
  },
  arrow: {
    icon: IconArrowUpRight,
    title: "Arrow",
    hint: "Drag across the image to draw an arrow.",
  },
  pen: { icon: IconPencil, title: "Pen", hint: "Draw on the image with your mouse or finger." },
  cover: {
    icon: IconSquareFilled,
    title: "Cover",
    hint: "Drag over private details. The exported PNG uses solid blocks.",
  },
  pin: { icon: IconNumber1Small, title: "Pin", hint: "Click the image to add a numbered pin." },
  text: {
    icon: IconTextSize,
    title: "Text",
    hint: "Type a label, then click the image to place it.",
  },
} as const
const names = ["Red", "Yellow", "Blue", "Black", "White"]

type Props = {
  tool: Tool
  setTool: (tool: Tool) => void
  color: string
  setColor: (color: string) => void
  text: string
  setText: (text: string) => void
  undo: () => void
  redo: () => void
  hasPrevious: boolean
  hasNext: boolean
}

export function Tools({
  tool,
  setTool,
  color,
  setColor,
  text,
  setText,
  undo,
  redo,
  hasPrevious,
  hasNext,
}: Props) {
  return (
    <div className="grid min-w-0 justify-items-center gap-2">
      <div className="bg-card flex w-full max-w-2xl items-center justify-center gap-0.5 rounded-xl border p-1 shadow-xs sm:w-fit sm:gap-1 sm:p-1.5">
        {TOOLS.map((key) => {
          const { icon: Icon, title } = controls[key]
          return (
            <Button
              key={key}
              aria-label={title}
              aria-pressed={tool === key}
              title={title}
              variant={tool === key ? "lemon" : "ghost"}
              onClick={() => setTool(key)}
              className="h-10 min-w-0 flex-1 shrink gap-1 px-1.5 sm:px-2.5"
            >
              <Icon className={cn("size-4.5", key === "pin" && "rounded-full border-[1.5px]")} />
              <span className="hidden text-xs sm:inline">{title}</span>
            </Button>
          )
        })}
        <span className="bg-border mx-1 h-5 w-px" />
        <Button
          aria-label="Undo"
          title="Undo"
          variant="ghost"
          className="h-10 min-w-0 flex-1 shrink px-1 sm:px-2"
          disabled={!hasPrevious}
          onClick={undo}
        >
          <IconArrowBackUp className="size-5" />
        </Button>
        <Button
          aria-label="Redo"
          title="Redo"
          variant="ghost"
          className="h-10 min-w-0 flex-1 shrink px-1 sm:px-2"
          disabled={!hasNext}
          onClick={redo}
        >
          <IconArrowForwardUp className="size-5" />
        </Button>
      </div>
      {tool !== "frame" && tool !== "cover" && (
        <div className="flex max-w-full flex-wrap items-center justify-center gap-3">
          {tool === "text" && (
            <Input
              className="h-9 w-40"
              aria-label="Label text"
              placeholder="Type a label"
              maxLength={64}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          )}
          <div className="flex gap-2 py-1">
            {INKS.map((ink, i) => (
              <button
                type="button"
                className={cn(
                  "grid size-7 place-items-center rounded-full border border-black/10",
                  ink === color && "ring-foreground ring-offset-background ring-2 ring-offset-2",
                )}
                key={ink}
                aria-label={`${names[i]} ink`}
                title={names[i]}
                aria-pressed={ink === color}
                onClick={() => setColor(ink)}
                style={{ backgroundColor: ink }}
              >
                {ink === color && (
                  <IconCheck
                    className={cn("size-4", i === 1 || i === 4 ? "text-ink" : "text-white")}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ToolHint({ tool, sample }: { tool: Tool; sample: boolean }) {
  return (
    <p
      className="text-muted-foreground text-center text-sm"
      id="canvas-instructions"
      aria-live="polite"
    >
      {tool === "frame" && !sample
        ? "Drop or paste another image to replace this one."
        : controls[tool].hint}
      {tool !== "frame" && (
        <span className="sr-only">
          {" "}
          Use the arrow keys to move and Enter to place a mark or start and end a stroke. Press
          Escape to cancel.
        </span>
      )}
    </p>
  )
}
