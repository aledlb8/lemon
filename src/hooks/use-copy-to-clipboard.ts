"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

export function useCopyToClipboard() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy(text: string, id = "default") {
    try {
      await navigator.clipboard.writeText(text)
      clearTimeout(timer.current)
      setCopiedId(id)
      timer.current = setTimeout(() => setCopiedId(null), 2000)
      toast.success("Copied to clipboard.")
      return true
    } catch {
      setCopiedId(null)
      toast.error("Clipboard unavailable. Copy the text manually.")
      return false
    }
  }

  return { copy, copiedId }
}
