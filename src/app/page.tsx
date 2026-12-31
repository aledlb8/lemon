import {
  IconArrowUpRight,
  IconBrandGithub,
  IconCrop,
  IconPencil,
  IconSquareFilled,
  IconWand,
} from "@tabler/icons-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Brand } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { PostcardFolder } from "@/features/landing/postcard-folder"
import { SelfHostDialog } from "@/features/landing/self-host-dialog"
import { getSessionUser } from "@/server/auth/session"

const shortcuts = [
  {
    tool: "frame",
    title: "Frame a screenshot",
    text: "Choose a background and fit any format.",
    icon: IconCrop,
    color: "bg-[#f9e789]",
  },
  {
    tool: "arrow",
    title: "Point something out",
    text: "Draw an arrow or add a numbered pin.",
    icon: IconPencil,
    color: "bg-[#cfbefa]",
  },
  {
    tool: "cover",
    title: "Hide private details",
    text: "Cover sensitive text before sharing.",
    icon: IconSquareFilled,
    color: "bg-[#a9dec6]",
  },
] as const

export default async function HomePage() {
  if (await getSessionUser()) redirect("/dashboard")
  return (
    <div className="mx-auto flex min-h-dvh max-w-[85rem] flex-col px-4 sm:px-8 lg:px-16">
      <header className="flex items-center justify-between gap-2 py-5 sm:py-7">
        <Brand className="text-xl min-[360px]:text-[1.4rem] sm:text-[1.7rem] max-sm:[&_img]:size-8" />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" className="hidden md:inline-flex md:max-lg:px-2">
            <Link href="/studio">
              <IconWand />
              Studio
            </Link>
          </Button>
          <Button asChild variant="ghost" className="hidden md:inline-flex md:max-lg:px-2">
            <Link href="/c/italy">Sample collection</Link>
          </Button>
          <ThemeToggle className="hidden sm:inline-flex" />
          <span aria-hidden="true" className="bg-border mx-2 hidden h-6 w-px sm:block" />
          <Button asChild variant="ghost" className="max-sm:px-2">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button
            asChild
            className="rounded-full max-sm:h-9 max-sm:px-3 max-[360px]:text-[.8125rem]"
          >
            <Link href="/register">
              Get started <IconArrowUpRight className="hidden sm:block" />
            </Link>
          </Button>
        </nav>
      </header>
      <main className="flex grow flex-col justify-center">
        <div className="grid items-center gap-6 pt-7 pb-12 sm:pt-10 md:grid-cols-2 md:gap-4 md:pt-6 md:pb-14 lg:gap-8 lg:pt-8 lg:pb-16">
          <section className="max-md:text-center">
            <h1 className="text-[clamp(2.4rem,12.8vw,4.75rem)] font-[650] leading-[1.05] tracking-[-.055em] md:text-[clamp(3rem,6.1vw,5.4rem)]">
              Your shots,
              <br />
              made to{" "}
              <em className="font-editorial relative inline-block font-[480] tracking-[-.05em]">
                share.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 231 20"
                  preserveAspectRatio="none"
                  className="text-lemon absolute -bottom-[.13em] -left-[.02em] -z-10 h-[.25em] w-[104%] dark:text-yellow-500"
                >
                  <path fill="currentColor" d="M3 12Q81-7 225 5q13 4-2 7Q118 5 10 20q-12 1-7-8Z" />
                </svg>
              </em>
            </h1>
            <p className="text-muted-foreground mt-6 max-w-md text-base leading-relaxed text-pretty max-md:mx-auto sm:mt-8 sm:text-lg lg:text-xl">
              A home for your screenshots and files. Mark up an image, organize your favorites, and
              share a collection with one link.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 max-[450px]:flex-col max-md:justify-center sm:mt-8 lg:gap-x-5">
              <Button
                asChild
                variant="lemon"
                size="lg"
                className="h-[3.35rem] rounded-full px-7 text-base"
              >
                <Link href="/studio">
                  <IconWand className="size-5" />
                  Try the studio
                </Link>
              </Button>
              <span className="text-muted-foreground text-sm">No account needed</span>
            </div>
          </section>
          <PostcardFolder />
        </div>
        <nav
          aria-label="Studio shortcuts"
          className="grid gap-2 border-y py-5 md:grid-cols-3 md:py-7"
        >
          {shortcuts.map(({ tool, title, text, icon: Icon, color }) => (
            <Link
              key={tool}
              href={`/studio?tool=${tool}`}
              className="group flex min-w-0 items-center gap-4 rounded-xl p-2.5 transition-colors hover:bg-muted md:max-lg:flex-col md:max-lg:items-start md:max-lg:gap-3 lg:px-4"
            >
              <span
                className={`${color} text-ink grid size-11 shrink-0 place-items-center rounded-[.9rem] transition-transform group-hover:-rotate-6`}
              >
                <Icon className="size-[22px]" stroke={1.75} />
              </span>
              <span>
                <span className="flex items-center gap-1 font-semibold tracking-tight">
                  {title}
                  <IconArrowUpRight className="size-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className="text-muted-foreground mt-1 block text-sm text-pretty">{text}</span>
              </span>
            </Link>
          ))}
        </nav>
      </main>
      <footer className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 py-4 text-sm sm:py-6">
        <a
          className="hover:text-foreground inline-flex items-center gap-2"
          href="https://github.com/aledlb8/lemon"
          rel="noopener noreferrer"
          target="_blank"
        >
          <IconBrandGithub className="size-5" />
          Open source
        </a>
        <div className="flex items-center">
          <ThemeToggle className="sm:hidden" />
          <SelfHostDialog />
        </div>
      </footer>
    </div>
  )
}
