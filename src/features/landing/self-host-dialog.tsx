"use client"

import { IconBrandGithub, IconCheck, IconCopy, IconServer } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"

const steps = [
  {
    title: "Install Lemon",
    description: "Use Node.js 26 and Bun 1.5.",
    code: "git clone https://github.com/aledlb8/lemon.git\ncd lemon\nbun install --frozen-lockfile",
  },
  {
    title: "Configure the server",
    description:
      "Copy .env.example to .env.local and set these values. Use a private Vercel Blob store.",
    code: 'MONGODB_URI="mongodb://127.0.0.1:27017/lemon"\nBLOB_READ_WRITE_TOKEN="your_private_store_token"\nAPP_ORIGIN="http://localhost:3000"',
  },
  {
    title: "Create the first administrator and start Lemon",
    description:
      "Save the initial password in a safe place. Sign in at localhost:3000 and change it.",
    code: "bun run db:indexes\nbun run admin:create\nbun run dev",
  },
] as const

export function SelfHostDialog() {
  const { copy, copiedId } = useCopyToClipboard()
  return (
    <Dialog
      title="Self-host Lemon"
      description="Run your own invite-only instance."
      className="max-w-2xl"
      trigger={
        <Button variant="ghost" className="text-muted-foreground">
          <IconServer /> Self-host
        </Button>
      }
    >
      <ol className="grid min-w-0 gap-5">
        {steps.map(({ title, description, code }, index) => (
          <li key={title} className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">
              {index + 1}. {title}
            </h3>
            <p className="text-muted-foreground text-sm">{description}</p>
            <div className="bg-muted/60 flex items-start gap-2 rounded-lg border p-2">
              <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all p-1 text-xs">
                <code>{code}</code>
              </pre>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Copy step ${index + 1}`}
                onClick={() => copy(code, title)}
              >
                {copiedId === title ? <IconCheck /> : <IconCopy />}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <a
        className="text-primary inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"
        href="https://github.com/aledlb8/lemon#readme"
        target="_blank"
        rel="noopener noreferrer"
      >
        <IconBrandGithub className="size-4" /> Deployment and migration guide
      </a>
    </Dialog>
  )
}
