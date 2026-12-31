import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "bg-input/30 border-input placeholder:text-muted-foreground h-10 w-full min-w-0 rounded-lg border px-3 text-base sm:text-sm",
        "focus-visible:border-primary focus-visible:outline-primary aria-invalid:border-destructive disabled:opacity-50",
        className,
      )}
      {...props}
    />
  )
}
