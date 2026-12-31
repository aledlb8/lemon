import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import type { Metadata } from "next"
import { Toaster } from "@/components/ui/sonner"
import "@fontsource-variable/fraunces/wght-italic.css"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "Lemon · A home for your screenshots", template: "%s · Lemon" },
  description:
    "Edit images in your browser, organize screenshots and files, and share collections with one link. Includes a ShareX uploader.",
}

// Apply an explicit preference before paint, even on public pages.
const applyTheme = `try{if(localStorage.getItem("lemon-theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <script>{applyTheme}</script>
      </head>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
