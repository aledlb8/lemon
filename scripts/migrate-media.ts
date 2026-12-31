import { parseArgs } from "node:util"
import { loadEnvConfig } from "@next/env"
import mongoose from "mongoose"
import { dbConnect } from "@/server/db"
import { migrateMedia } from "@/server/media/migration"

async function main() {
  loadEnvConfig(process.cwd())
  const { values } = parseArgs({
    options: {
      "source-store": { type: "string" },
      apply: { type: "boolean" },
      "delete-public": { type: "boolean" },
    },
  })
  if (values["delete-public"] && (!values.apply || !process.env.LEGACY_BLOB_READ_WRITE_TOKEN)) {
    throw new Error("Cleanup requires --apply, --delete-public and LEGACY_BLOB_READ_WRITE_TOKEN.")
  }
  const mode = !values.apply ? "report" : values["delete-public"] ? "cleanup" : "copy"
  if (mode === "report") console.log("Report only. No files or records will be changed.")
  mongoose.set("autoIndex", false)
  mongoose.set("autoCreate", false)
  await dbConnect()
  const summary = await migrateMedia(mode, values["source-store"])
  console.table(summary)
  if (summary.failed > 0) process.exitCode = 1
}

main()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error &&
        (error.message.startsWith("Cleanup requires") ||
          error.message === "Invalid source store ID.")
        ? error.message
        : "Migration failed. Verify the configuration and command flags.",
    )
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
