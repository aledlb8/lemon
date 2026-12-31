import { rotateUploadKey } from "@/server/auth/accounts"
import { requireUser } from "@/server/auth/session"
import { enforceLimit } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"

export const POST = route(async () => {
  const user = await requireUser()
  await enforceLimit("rotateKey", user._id.toString())
  return json({ uploadKey: await rotateUploadKey(user) })
})
