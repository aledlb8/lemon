"use client"

import { IconMoon, IconSun } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"

function toggleTheme() {
  const root = document.documentElement
  const theme = root.dataset.theme === "dark" ? "light" : "dark"
  // Commit the new palette in one frame before restoring hover transitions.
  root.dataset.switchingTheme = ""
  root.dataset.theme = theme
  root.getBoundingClientRect()
  delete root.dataset.switchingTheme

  try {
    localStorage.setItem("lemon-theme", theme)
  } catch {
    // A blocked storage API should only disable persistence.
  }
}

export function ThemeToggle({ className }: { className?: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label="Switch color theme"
      title="Switch color theme"
      onClick={toggleTheme}
    >
      <IconMoon className="size-[18px] dark:hidden" />
      <IconSun className="hidden size-[18px] dark:block" />
    </Button>
  )
}
