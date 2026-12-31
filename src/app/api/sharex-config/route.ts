import { shareXConfig } from "@/lib/sharex"
import { rotateUploadKey } from "@/server/auth/accounts"
import { requireUser } from "@/server/auth/session"
import { appOrigin } from "@/server/http/origin"
import { enforceLimit } from "@/server/http/rate-limit"
import { route } from "@/server/http/route"

// Generating a configuration rotates the secret. GET must never perform this action.
export const POST = route(async () => {
  const user = await requireUser()
  const origin = appOrigin()
  await enforceLimit("sharex", user._id.toString())
  await enforceLimit("rotateKey", user._id.toString())
  const uploadKey = await rotateUploadKey(user)
  return new Response(JSON.stringify(shareXConfig(origin, uploadKey), null, 2), {
    headers: {
      "content-type": "application/octet-stream",
      "content-disposition": 'attachment; filename="lemon.sxcu"',
      "cache-control": "private, no-store",
    },
  })
})
