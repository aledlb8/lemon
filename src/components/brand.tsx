import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"

export function LemonMark({ className }: { className?: string }) {
  return (
    <Image
      src="/icon.svg"
      alt=""
      width={44}
      height={44}
      unoptimized
      loading="eager"
      className={cn("size-10", className)}
    />
  )
}

export function Brand({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 text-[1.7rem] font-extrabold leading-none tracking-[-.065em]",
        className,
      )}
    >
      <LemonMark />
      Lemon
    </Link>
  )
}
