import mongoose, { type ClientSession } from "mongoose"
import { type Account, ROLE } from "@/lib/contracts"
import { dbConnect } from "@/server/db"
import { HttpError, isDuplicateKey } from "@/server/http/errors"
import { InviteModel } from "@/server/models/invite"
import { type User, UserModel } from "@/server/models/user"
import type { Registration } from "@/server/validation"
import { canUpgradePassword, hashPassword, verifyPassword } from "./passwords"
import { generateToken, hashToken } from "./tokens"

export function accountInfo(user: User): Account {
  return {
    id: user._id.toString(),
    email: user.email,
    username: user.username,
    role: user.role,
    defaultVisibility: user.settings?.defaultVisibility ?? "public",
    hasUploadKey: Boolean(user.uploadKeyHash),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export async function authenticate(identifier: string, password: string) {
  await dbConnect()
  const filter = identifier.includes("@") ? { email: identifier } : { username: identifier }
  const user = await UserModel.findOne(filter).select("+passwordHash").lean()
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid credentials.")
  }
  if (user.role === ROLE.banned) throw new HttpError(403, "Account disabled.")

  if (canUpgradePassword(password, user.passwordHash)) {
    // Do not overwrite a password just changed by another session.
    await UserModel.updateOne(
      { _id: user._id, passwordHash: user.passwordHash },
      { $set: { passwordHash: await hashPassword(password) } },
    )
  }
  return user
}

export async function registerAccount({ email, username, password, inviteCode }: Registration) {
  await dbConnect()
  const available = { code: inviteCode, usedBy: null, usedAt: null }
  const invalidInvite = new HttpError(400, "Invite code is invalid or used.")
  if (!(await InviteModel.exists(available))) throw invalidInvite

  const uploadKey = generateToken(24)
  const newUser = {
    _id: new mongoose.Types.ObjectId(),
    email,
    username,
    passwordHash: await hashPassword(password),
    uploadKeyHash: hashToken(uploadKey),
  }

  async function create(session?: ClientSession) {
    const claim = await InviteModel.updateOne(
      available,
      { $set: { usedBy: newUser._id, usedAt: new Date() } },
      { session },
    )
    if (!claim.modifiedCount) throw invalidInvite

    try {
      return await new UserModel(newUser).save({ session })
    } catch (error) {
      // Standalone MongoDB lacks transactions. Release only this failed reservation,
      // and never re-open a code after an ambiguous write acknowledgement.
      if (!session && (isDuplicateKey(error) || error instanceof mongoose.Error.ValidationError)) {
        await InviteModel.updateOne(
          { code: inviteCode, usedBy: newUser._id },
          { $set: { usedBy: null, usedAt: null } },
        )
      }
      throw error
    }
  }

  const connection = mongoose.connection
  const topology = await connection.db?.admin().command({ hello: 1 })
  try {
    const user =
      topology?.setName || topology?.msg === "isdbgrid"
        ? await connection.transaction(create)
        : await create()
    return { user, uploadKey }
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, "Email or username already in use.")
    throw error
  }
}

export async function changePassword(user: User, current: string, next: string) {
  const record = await UserModel.findById(user._id).select("+passwordHash").lean()
  if (!record || !(await verifyPassword(current, record.passwordHash))) {
    throw new HttpError(400, "Current password is incorrect.")
  }

  // Incrementing the version revokes older sessions in the same atomic update.
  const updated = await UserModel.findOneAndUpdate(
    { _id: user._id, passwordHash: record.passwordHash, role: { $ne: ROLE.banned } },
    { $set: { passwordHash: await hashPassword(next) }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  ).lean()
  if (!updated) throw new HttpError(409, "Account changed. Please sign in again.")
  return updated
}

export async function changeUsername(user: User, username: string) {
  if (username === user.username) throw new HttpError(400, "Choose a new username to update.")
  try {
    const result = await UserModel.updateOne(
      { _id: user._id, username: user.username },
      { $set: { username } },
    )
    if (!result.matchedCount) throw new HttpError(409, "Account changed. Please refresh.")
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, "Username is already taken.")
    throw error
  }
}

export async function rotateUploadKey(user: User) {
  const key = generateToken(24)
  const result = await UserModel.updateOne(
    { _id: user._id, role: { $ne: ROLE.banned }, uploadKeyHash: user.uploadKeyHash ?? null },
    { $set: { uploadKeyHash: hashToken(key) } },
  )
  if (!result.modifiedCount) throw new HttpError(409, "The upload key has changed. Please refresh.")
  return key
}
