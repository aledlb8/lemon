import type { MediaItem } from "./contracts"
import { type Postcard, postcardSrc } from "./postcards"

type Entry = Pick<MediaItem, "id" | "originalName" | "size"> | Postcard

// ZIP entries must be flat, portable filenames, even for historical uploads.
export function portableName(name: string) {
  const clean = name
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\p{C}]/gu, "_")
    .trim()
    .replace(/^[. ]+/, "")
    .slice(0, 130)
    .replace(/[. ]+$/, "")
  if (!clean) return "lemon"
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(clean) ? `_${clean}` : clean
}

export function archiveEntries(items: readonly Entry[]) {
  const taken = new Set<string>()
  return items.map((item) => {
    const sample = !("originalName" in item)
    const filename = portableName(sample ? `${item.title}.webp` : item.originalName)
    const dot = filename.lastIndexOf(".")
    const stem = dot > 0 ? filename.slice(0, dot) : filename
    const extension = dot > 0 ? filename.slice(dot) : ""
    let name = filename
    let n = 2
    while (taken.has(name.toLowerCase())) name = `${stem} (${n++})${extension}`
    taken.add(name.toLowerCase())
    return {
      name,
      src: sample ? postcardSrc(item.id) : `/api/media/${item.id}/download`,
      size: sample ? undefined : item.size,
    }
  })
}
