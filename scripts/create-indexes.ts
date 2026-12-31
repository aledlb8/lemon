import { loadEnvConfig } from "@next/env"
import mongoose from "mongoose"
import { dbConnect } from "@/server/db"
import { CollectionModel } from "@/server/models/collection"
import { InviteModel } from "@/server/models/invite"
import { MediaModel } from "@/server/models/media"
import { RateLimitModel } from "@/server/models/rate-limit"
import { SessionModel } from "@/server/models/session"
import { UserModel } from "@/server/models/user"

async function main() {
  loadEnvConfig(process.cwd())
  mongoose.set("autoIndex", false)
  mongoose.set("autoCreate", false)
  await dbConnect()

  // createIndexes is additive. Never remove indexes managed by the operator.
  for (const model of [
    UserModel,
    InviteModel,
    SessionModel,
    MediaModel,
    CollectionModel,
    RateLimitModel,
  ]) {
    console.log(`Checking ${model.collection.name}`)
    await model.createIndexes()
  }
  console.log("All application indexes are ready.")
}

main()
  .catch((error: unknown) => {
    const code = error && typeof error === "object" && "code" in error ? error.code : null
    console.error(
      "Index setup failed. Check your database connection, permissions and existing indexes.",
      typeof code === "number" ? `MongoDB error ${code}.` : "",
    )
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
