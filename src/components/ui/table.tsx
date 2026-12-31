import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Column<T> = {
  label: string
  content: (row: T) => ReactNode
  align?: "right"
}

type TableProps<T> = {
  label: string
  rows: T[]
  columns: Column<T>[]
}

/** Keep a single set of controls when columns stack on small screens. */
export function Table<T extends { id: string }>({ label, rows, columns }: TableProps<T>) {
  return (
    <table aria-label={label} className="w-full text-sm max-lg:block">
      <thead className="border-b max-lg:sr-only">
        <tr>
          {columns.map(({ label, align }) => (
            <th
              key={label}
              scope="col"
              className={cn(
                "text-muted-foreground h-10 px-2 text-left font-medium whitespace-nowrap",
                align === "right" && "text-right",
              )}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y max-lg:block max-lg:border-t">
        {rows.map((row) => (
          <tr key={row.id} className="max-lg:grid max-lg:gap-3 max-lg:py-4 lg:hover:bg-muted/50">
            {columns.map(({ label, content, align }) => {
              const value = content(row)
              return (
                <td
                  key={label}
                  className={cn(
                    "min-w-0 align-middle wrap-anywhere max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-4 max-lg:text-right lg:p-2",
                    align === "right" && "lg:text-right",
                    value == null && "max-lg:hidden",
                  )}
                >
                  <span
                    className="text-muted-foreground shrink-0 text-xs lg:hidden"
                    aria-hidden="true"
                  >
                    {label}
                  </span>
                  <div className="min-w-0">{value}</div>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
