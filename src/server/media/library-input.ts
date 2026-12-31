import { z } from "zod"
import {
  COLLECTION_COLORS,
  type CollectionColor,
  MAX_SELECTION,
  NOTE_LENGTH,
  TAG_LENGTH,
  TAG_LIMIT,
} from "@/lib/library"

const id = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, "Invalid file ID.")
  .toLowerCase()
const selection = z
  .array(id)
  .min(1)
  .max(MAX_SELECTION)
  .transform((list) => [...new Set(list)])
const tag = z
  .string()
  .trim()
  .min(1)
  .max(TAG_LENGTH)
  .toLowerCase()
  .regex(/^[^,\r\n]+$/)

export const organizeSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("favorite"), ids: selection, favorite: z.boolean() }),
  z.strictObject({
    action: z.literal("details"),
    id,
    note: z.string().trim().max(NOTE_LENGTH),
    tags: z
      .array(tag)
      .max(TAG_LIMIT)
      .transform((list) => [...new Set(list)]),
  }),
])

const details = {
  name: z.string().trim().min(1, "Choose a collection name.").max(60),
  description: z.string().trim().max(240).default(""),
  color: z.enum(Object.keys(COLLECTION_COLORS) as CollectionColor[]).default("citron"),
}

export const createCollectionSchema = z.strictObject({ ...details, ids: selection.optional() })
export const changeCollectionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("edit"), ...details }),
  z.strictObject({ action: z.literal("add"), ids: selection }),
  z.strictObject({ action: z.literal("remove"), ids: selection }),
  z.strictObject({ action: z.literal("share"), enabled: z.boolean() }),
])

export type OrganizeInput = z.infer<typeof organizeSchema>
export type CollectionInput = z.infer<typeof createCollectionSchema>
export type CollectionChange = z.infer<typeof changeCollectionSchema>
