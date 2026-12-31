import { stdin, stdout } from "node:process"
import { createInterface } from "node:readline/promises"
import { parseArgs } from "node:util"
import { loadEnvConfig } from "@next/env"
import mongoose from "mongoose"
import { ROLE } from "@/lib/contracts"
import { hashPassword } from "@/server/auth/passwords"
import { generateToken } from "@/server/auth/tokens"
import { dbConnect } from "@/server/db"
import { isDuplicateKey } from "@/server/http/errors"
import { UserModel } from "@/server/models/user"
import { credentialsSchema } from "@/server/validation"

async function main() {
  loadEnvConfig(process.cwd())
  const { values } = parseArgs({
    options: { email: { type: "string" }, username: { type: "string" } },
  })
  const prompt = createInterface({ input: stdin, output: stdout })
  try {
    const email = values.email ?? (await prompt.question("Administrator email: "))
    const username = values.username ?? (await prompt.question("Administrator username: "))
    const password = `L1-${generateToken(20)}`
    const result = credentialsSchema.safeParse({ email, username, password })
    if (!result.success) {
      console.error(result.error.issues[0]?.message)
      process.exitCode = 1
      return
    }

    await dbConnect()
    await UserModel.createIndexes()
    if (await UserModel.exists({ role: ROLE.admin })) {
      console.error("An administrator already exists. No account was created.")
      process.exitCode = 1
      return
    }
    await UserModel.create({
      email: result.data.email,
      username: result.data.username,
      role: ROLE.admin,
      passwordHash: await hashPassword(password),
    })
    console.log(
      `Created @${result.data.username}. Sign in and change the password in Account overview.`,
    )
    console.log(`Initial password: ${password}`)
  } finally {
    prompt.close()
    await mongoose.disconnect()
  }
}

main().catch((error: unknown) => {
  console.error(
    isDuplicateKey(error)
      ? "Email or username already exists."
      : "Admin creation failed. Check your MongoDB configuration.",
  )
  process.exitCode = 1
})
