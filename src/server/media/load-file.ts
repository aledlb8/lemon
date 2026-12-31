import { notFound, redirect } from "next/navigation"
import { cache } from "react"
import { getSessionUser } from "@/server/auth/session"
import { canViewMedia } from "./access"
import { findMedia } from "./queries"
import { isLegacySourceMissing } from "./storage"

// Metadata, preview pages and the Studio must use the same access decision and storage check.
export const loadFile = cache(async (id: string) => {
  const file = await findMedia(id)
  if (!file) notFound()
  const viewer = await getSessionUser()
  if (!canViewMedia(viewer, file)) {
    if (!viewer) redirect("/login")
    notFound()
  }
  if (await isLegacySourceMissing(file)) notFound()
  return { file, viewer }
})
