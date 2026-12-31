"use client"

import { useEffect, useEffectEvent, useState } from "react"

export function isTextInput(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest("input, textarea, select"))
  )
}

// Keep dropped files out of the browser's default "open file" navigation.
// Never intercept normal paste in editable fields or behind a modal.
export function useFileInput(receive: (files: File[]) => void, allowDialog = false) {
  const [dragging, setDragging] = useState(false)
  const accept = useEffectEvent(receive)
  useEffect(() => {
    const available = () =>
      allowDialog || !document.querySelector('[role="dialog"],[role="alertdialog"]')
    function over(event: DragEvent) {
      if (!event.dataTransfer?.types.includes("Files")) return
      event.preventDefault()
      event.dataTransfer.dropEffect = available() ? "copy" : "none"
      setDragging(available())
    }
    function leave(event: DragEvent) {
      if (!event.relatedTarget) setDragging(false)
    }
    function drop(event: DragEvent) {
      setDragging(false)
      const files = event.dataTransfer?.files
      if (!files?.length) return
      event.preventDefault()
      if (available()) accept(Array.from(files))
    }
    function paste(event: ClipboardEvent) {
      const files = event.clipboardData?.files
      if (!files?.length || isTextInput(event.target) || !available() || event.defaultPrevented)
        return
      event.preventDefault()
      accept(Array.from(files))
    }
    window.addEventListener("dragover", over)
    window.addEventListener("dragleave", leave)
    window.addEventListener("drop", drop)
    window.addEventListener("paste", paste)
    return () => {
      window.removeEventListener("dragover", over)
      window.removeEventListener("dragleave", leave)
      window.removeEventListener("drop", drop)
      window.removeEventListener("paste", paste)
    }
  }, [allowDialog])
  return dragging
}
