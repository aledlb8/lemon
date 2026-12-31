import { IMAGE_TYPES } from "@/lib/media"
import { fitWithin } from "./composition"

export type StudioSource = { src: string; name: string; sample: boolean }
export type ImageDocument = { canvas: HTMLCanvasElement; name: string; sample: boolean }

export async function openImage(source: StudioSource | File): Promise<ImageDocument> {
  const local = source instanceof File
  if (local && !IMAGE_TYPES.includes(source.type))
    throw new Error("Choose a PNG, JPEG, WebP, GIF, BMP or AVIF image.")
  if (local && source.size > 32 * 1024 * 1024) throw new Error("Choose an image under 32 MB.")
  const url = local ? URL.createObjectURL(source) : source.src
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight) throw new Error()
    const size = fitWithin({ width: image.naturalWidth, height: image.naturalHeight })
    const canvas = document.createElement("canvas")
    canvas.width = size.width
    canvas.height = size.height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error()
    ctx.imageSmoothingQuality = "high"
    // Freeze animated sources on one frame and strip source metadata.
    ctx.drawImage(image, 0, 0, size.width, size.height)
    return { canvas, name: source.name, sample: !local && source.sample }
  } catch {
    throw new Error("Couldn’t open this image. Check the file and try again.")
  } finally {
    if (local) URL.revokeObjectURL(url)
  }
}

export function outputName(name: string) {
  return `${
    name
      .replace(/\.[^./\\]+$/, "")
      .slice(0, 125)
      .trim() || "image"
  }-lemon.png`
}
