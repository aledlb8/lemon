"use client"

import { useState } from "react"

export function useFileSelection<T extends { id: string }>(items: readonly T[]) {
  const [ids, setIds] = useState<string[] | null>(null)
  const selecting = ids !== null
  const selected = items.filter((item) => ids?.includes(item.id))
  const all = items.length > 0 && selected.length === items.length

  function forCard(id: string) {
    if (!ids) return
    return {
      checked: ids.includes(id),
      toggle: () =>
        setIds((current) =>
          current?.includes(id) ? current.filter((key) => key !== id) : [...(current ?? []), id],
        ),
    }
  }

  return {
    selected,
    selecting,
    all,
    forCard,
    start: () => setIds([]),
    finish: () => setIds(null),
    toggleAll: () => setIds(all ? [] : items.map((item) => item.id)),
  }
}
