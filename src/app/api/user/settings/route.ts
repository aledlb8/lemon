import { accountInfo } from "@/server/auth/accounts"
import { requireUser } from "@/server/auth/session"
import { readJson } from "@/server/http/body"
import { json, route } from "@/server/http/route"
import { UserModel } from "@/server/models/user"
import { settingsSchema } from "@/server/validation"

export const GET = route(async () => json({ user: accountInfo(await requireUser()) }))

export const POST = route(async (request) => {
  const user = await requireUser()
  const { defaultVisibility } = await readJson(request, settingsSchema)
  await UserModel.updateOne(
    { _id: user._id },
    { $set: { "settings.defaultVisibility": defaultVisibility } },
  )
  return json({ ok: true })
})
