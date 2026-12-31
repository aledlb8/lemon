import { z } from "zod"
import { VISIBILITIES } from "@/lib/contracts"
import { HttpError } from "@/server/http/errors"

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_-]{3,20}$/, "Use 3–20 letters, numbers, underscores or dashes.")

const email = z
  .string()
  .trim()
  .max(200)
  .toLowerCase()
  .pipe(z.email({ error: "Invalid email address." }))
const password = z
  .string()
  .min(10, "Passwords need at least 10 characters.")
  .max(128)
  .regex(/[a-z]/i, "Include a letter in your password.")
  .regex(/\d/, "Include a number in your password.")

export const credentialsSchema = z.object({ email, username: usernameSchema, password })
export const registerSchema = credentialsSchema.extend({
  inviteCode: z.string().trim().min(1).max(100).toUpperCase(),
})
export type Registration = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(200).toLowerCase(),
  password: z.string().min(1).max(1024),
})

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1).max(1024),
    nextPassword: password,
  })
  .refine(
    ({ currentPassword, nextPassword }) => currentPassword !== nextPassword,
    "The new password must be different from the current password.",
  )

export const usernameChangeSchema = z.object({ username: usernameSchema })
export const settingsSchema = z.object({ defaultVisibility: z.enum(VISIBILITIES) })
export const mediaChangeSchema = z.object({ visibility: z.enum(VISIBILITIES) })
export const giftSchema = z.object({
  username: usernameSchema,
  count: z.int().min(1).max(10).default(1),
})
export const waveSchema = z.object({ count: z.int().min(1).max(5).default(1) })
export const banSchema = z.object({ banned: z.boolean() })

export function isObjectId(id: string) {
  return /^[0-9a-f]{24}$/i.test(id)
}

export function requireObjectId(id: string) {
  if (!isObjectId(id)) throw new HttpError(400, "Invalid id.")
  return id
}
