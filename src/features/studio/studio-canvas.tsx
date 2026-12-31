"use client"

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import {
  beginMark,
  type Frame,
  imagePoint,
  layout,
  type Mark,
  moveMark,
  type Point,
  type Tool,
} from "./composition"
import { render } from "./render"

type Props = {
  source: HTMLCanvasElement
  frame: Frame
  tool: Tool
  color: string
  text: string
  marks: Mark[]
  commit: (mark: Mark) => void
}

export function StudioCanvas({ source, frame, tool, color, text, marks, commit }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const schedulePaint = useRef<(() => void) | null>(null)
  const pointer = useRef<number | null>(null)
  const draft = useRef<Mark | null>(null)
  const [cursor, setCursor] = useState<Point | null>(null)
  const bounds = layout(source, frame, 1440)
  const number = marks.filter((mark) => mark.tool === "pin").length + 1

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const box = layout(source, frame, 1440)
    let animation = 0
    const repaint = () => {
      animation = 0
      render(element, source, frame, draft.current ? [...marks, draft.current] : marks, box)
    }
    const requestRepaint = () => {
      if (!animation) animation = requestAnimationFrame(repaint)
    }
    repaint()
    schedulePaint.current = requestRepaint
    return () => {
      if (animation) cancelAnimationFrame(animation)
      schedulePaint.current = null
    }
  }, [source, frame, marks])

  function update(value: Mark | null) {
    draft.current = value
    schedulePaint.current?.()
  }

  function point(event: PointerEvent, clamp = false) {
    const rect = event.currentTarget.getBoundingClientRect()
    return imagePoint(
      {
        x: ((event.clientX - rect.left) / rect.width) * bounds.width,
        y: ((event.clientY - rect.top) / rect.height) * bounds.height,
      },
      bounds,
      clamp,
    )
  }

  function start(p: Point) {
    if (tool === "frame") return
    update(beginMark(tool, color, p, tool === "pin" ? String(number) : text.trim()))
  }

  function finish(p: Point | null) {
    if (draft.current && p) commit(moveMark(draft.current, p))
    update(null)
    pointer.current = null
  }

  function press(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || pointer.current !== null) return
    const p = point(event, tool === "cover")
    if (!p) return
    setCursor(null)
    pointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    start(p)
  }

  function move(event: PointerEvent) {
    if (pointer.current !== event.pointerId || !draft.current) return
    const p = point(event, true)
    if (p) update(moveMark(draft.current, p))
  }

  function navigate(event: KeyboardEvent) {
    if (pointer.current !== null) return
    if (event.key === "Escape") {
      setCursor(null)
      finish(null)
      return
    }
    const p = cursor ? { ...cursor } : { x: 0.5, y: 0.5 }
    const step = event.shiftKey ? 0.1 : 0.01
    switch (event.key) {
      case "ArrowUp":
        p.y -= step
        break
      case "ArrowDown":
        p.y += step
        break
      case "ArrowLeft":
        p.x -= step
        break
      case "ArrowRight":
        p.x += step
        break
      case " ":
      case "Enter": {
        event.preventDefault()
        if (event.repeat) return
        setCursor(p)
        if (draft.current) finish(p)
        else {
          start(p)
          if (tool === "pin" || tool === "text") finish(p)
        }
        return
      }
      default:
        return
    }
    event.preventDefault()
    const next = { x: Math.max(0, Math.min(1, p.x)), y: Math.max(0, Math.min(1, p.y)) }
    setCursor(next)
    if (draft.current) update(moveMark(draft.current, next))
  }

  return (
    <button
      type="button"
      className={cn(
        "relative block max-w-full shadow-[0_12px_36px_#171c211c]",
        tool === "frame" ? "cursor-default" : "touch-none cursor-crosshair",
      )}
      aria-label={tool === "frame" ? "Image preview" : "Annotate image"}
      aria-describedby="canvas-instructions"
      disabled={tool === "frame" || (tool === "text" && !text.trim())}
      style={{
        width: `min(100cqw, ${(100 * bounds.width) / bounds.height}cqh)`,
        aspectRatio: bounds.width / bounds.height,
      }}
      onKeyDown={navigate}
      onBlur={() => {
        if (pointer.current === null) {
          setCursor(null)
          finish(null)
        }
      }}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={(e) => {
        if (pointer.current === e.pointerId) finish(point(e, true))
      }}
      onLostPointerCapture={(e) => {
        if (pointer.current === e.pointerId) finish(null)
      }}
      onPointerCancel={(e) => {
        if (pointer.current === e.pointerId) finish(null)
      }}
    >
      <canvas ref={canvas} className="block size-full" width={bounds.width} height={bounds.height}>
        Edited image preview
      </canvas>
      {cursor && (
        <span
          className="pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-white bg-black/30 ring-1 ring-black"
          style={{
            left: `${((bounds.image.x + cursor.x * bounds.image.width) / bounds.width) * 100}%`,
            top: `${((bounds.image.y + cursor.y * bounds.image.height) / bounds.height) * 100}%`,
          }}
        />
      )}
    </button>
  )
}
