import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { Input } from "./input"

type FormInputProps = ComponentProps<"input"> & {
  name: string
  label: string
  hint?: string
}

export function FormInput({ label, name, id = name, hint, className, ...props }: FormInputProps) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        name={name}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn("h-10", className)}
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      )}
    </div>
  )
}
