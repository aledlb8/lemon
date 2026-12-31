export const MAX_FILE_SIZE = 4.5 * 1024 * 1024

// Only inert image and video formats may be served inline on the application origin.
export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/bmp",
]
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"]

export function previewKind(contentType: string) {
  if (IMAGE_TYPES.includes(contentType)) return "image"
  if (VIDEO_TYPES.includes(contentType)) return "video"
  return null
}

export function fileExtension(name: string) {
  const extension = name.split(".").at(-1)
  return name.includes(".") && extension && /^[a-z0-9]{1,12}$/i.test(extension)
    ? extension.toLowerCase()
    : "bin"
}
