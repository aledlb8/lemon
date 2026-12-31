import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

type Props = ComponentProps<"div">

export function Card({ className, ...props }: Props) {
  return (
    <div
      className={cn(
        "bg-card text-card-foreground flex min-w-0 flex-col gap-4 overflow-hidden rounded-xl border py-4 text-sm",
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: Props) {
  return <div className={cn("grid min-w-0 gap-1.5 px-4", className)} {...props} />
}

export function CardTitle({ className, ...props }: Props) {
  return <div className={cn("text-base font-medium leading-snug", className)} {...props} />
}

export function CardDescription({ className, ...props }: Props) {
  return <div className={cn("text-muted-foreground text-sm", className)} {...props} />
}

export function CardContent({ className, ...props }: Props) {
  return <div className={cn("px-4", className)} {...props} />
}
