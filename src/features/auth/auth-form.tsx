"use client"

import { IconLemon } from "@tabler/icons-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { FormInput } from "@/components/ui/form-input"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { errorMessage, formValues, request, saveConfig } from "@/lib/client"
import { shareXConfig } from "@/lib/sharex"

function RegistrationComplete({ uploadKey }: { uploadKey: string }) {
  const { copy, copiedId } = useCopyToClipboard()
  return (
    <section aria-live="polite" className="grid gap-4 rounded-2xl border bg-card p-6 text-sm">
      <h1 className="text-2xl font-semibold">Your ShareX upload key</h1>
      <p className="text-muted-foreground">
        Import the configuration into ShareX or copy the key now. Keep both private.
      </p>
      <code className="bg-muted rounded-lg px-3 py-2 break-all">{uploadKey}</code>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => saveConfig(shareXConfig(window.location.origin, uploadKey))}>
          Download config
        </Button>
        <Button variant="outline" onClick={() => copy(uploadKey)}>
          {copiedId ? "Copied!" : "Copy key"}
        </Button>
        <Button asChild variant="outline">
          <Link prefetch={false} href="/dashboard" replace>
            Go to dashboard
          </Link>
        </Button>
      </div>
    </section>
  )
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter()
  const register = mode === "register"
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const [uploadKey, setUploadKey] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    const values = formValues(event)
    setError("")
    startTransition(async () => {
      try {
        if (register) {
          const data = await request<{ uploadKey: string }>("/api/auth/register", "POST", values)
          setUploadKey(data.uploadKey)
        } else {
          await request("/api/auth/login", "POST", values)
          router.replace("/dashboard")
        }
      } catch (error) {
        setError(errorMessage(error))
      }
    })
  }

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center gap-6 px-5 py-12">
      <Link
        prefetch={false}
        href="/"
        className="text-primary inline-flex items-center justify-self-center gap-1 font-semibold"
      >
        <IconLemon aria-hidden="true" /> Lemon
      </Link>
      {uploadKey ? (
        <RegistrationComplete uploadKey={uploadKey} />
      ) : (
        <>
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-semibold tracking-tight">
              {register ? "Create your account" : "Welcome back"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {register ? "You’ll need an invite code to join." : "Sign in to manage your uploads."}
            </p>
          </div>
          <p className="text-muted-foreground hidden text-center text-sm noscript:block">
            Enable JavaScript to sign in or create an account.
          </p>
          <form
            method="post"
            onSubmit={submit}
            className="bg-card flex min-w-0 flex-col gap-4 rounded-2xl border p-6 shadow-sm noscript:hidden"
          >
            {register ? (
              <>
                <FormInput
                  name="email"
                  type="email"
                  label="Email"
                  autoComplete="email"
                  maxLength={200}
                  required
                />
                <FormInput
                  name="username"
                  label="Username"
                  autoComplete="username"
                  minLength={3}
                  maxLength={20}
                  hint="Use letters, numbers, dashes or underscores."
                  required
                />
              </>
            ) : (
              <FormInput
                name="identifier"
                label="Email or username"
                autoComplete="username"
                maxLength={200}
                required
              />
            )}
            <FormInput
              name="password"
              label="Password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 10 : undefined}
              maxLength={register ? 128 : 1024}
              required
              hint={register ? "10–128 characters, including a letter and a number." : undefined}
            />
            {register && (
              <FormInput
                name="inviteCode"
                label="Invite code"
                autoComplete="off"
                maxLength={100}
                required
              />
            )}
            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending} className="mt-1 h-10">
              {register
                ? pending
                  ? "Creating…"
                  : "Create account"
                : pending
                  ? "Signing in…"
                  : "Sign in"}
            </Button>
          </form>
          <p className="text-muted-foreground text-center text-sm">
            {register ? "Already have an account? " : "New here? "}
            <Link
              prefetch={false}
              className="text-foreground underline underline-offset-4"
              href={register ? "/login" : "/register"}
            >
              {register ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </>
      )}
    </main>
  )
}
