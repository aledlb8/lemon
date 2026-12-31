import { cn } from "@/lib/utils"

type Props = {
  src: string
  alt: string
  mode: "page" | "dialog"
  onError?: () => void
}

export function FullImage({ src, alt, mode, onError }: Props) {
  return (
    // biome-ignore lint/performance/noImgElement: Private images need session cookies and have unknown dimensions.
    <img
      src={src}
      alt={alt}
      onError={onError}
      className={cn(
        "mx-auto block max-w-full object-contain",
        mode === "dialog"
          ? "max-h-full rounded-lg"
          : "max-h-[max(16rem,calc(100dvh-15rem))] rounded-xl shadow-sm ring-1 ring-black/5",
      )}
    />
  )
}
