import type { Types } from "mongoose"
import { type AdminUser, ROLE, type Role } from "@/lib/contracts"
import { HttpError } from "@/server/http/errors"
import { InviteModel } from "@/server/models/invite"
import { UserModel } from "@/server/models/user"
import { newestFirst, offset, paginate } from "@/server/pagination"

export async function listUsers(page: number) {
  const counts = await UserModel.aggregate<{ _id: Role; total: number }>([
    { $group: { _id: "$role", total: { $sum: 1 } } },
  ])
  const count = (role: Role) => counts.find((item) => item._id === role)?.total ?? 0
  const stats = { admins: count(ROLE.admin), users: count(ROLE.user), banned: count(ROLE.banned) }
  const pagination = paginate(page, 50, stats.admins + stats.users + stats.banned)
  const rows = await UserModel.find()
    .select("email username role createdAt updatedAt")
    .sort(newestFirst)
    .skip(offset(pagination))
    .limit(pagination.pageSize)
    .lean()

  const invitations = await InviteModel.find({ usedBy: { $in: rows.map((row) => row._id) } })
    .select("usedBy ownedBy createdBy code")
    .lean()
  const byUser = new Map(invitations.map((invite) => [invite.usedBy?.toString(), invite]))
  const senders = await UserModel.find({
    _id: { $in: invitations.map((invite) => invite.ownedBy ?? invite.createdBy) },
  })
    .select("username")
    .lean()
  const usernames = new Map(senders.map((sender) => [sender._id.toString(), sender.username]))

  const users = rows.map((user): AdminUser => {
    const invitation = byUser.get(user._id.toString())
    const sender = invitation?.ownedBy ?? invitation?.createdBy
    return {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      invitedBy: sender ? (usernames.get(sender.toString()) ?? null) : null,
      inviteCode: invitation?.code ?? null,
    }
  })
  return { users, stats, pagination }
}

export async function setBan(adminId: Types.ObjectId, userId: string, banned: boolean) {
  if (adminId.equals(userId)) throw new HttpError(400, "Cannot ban yourself.")
  const role = banned ? ROLE.banned : ROLE.user
  const updated = await UserModel.findOneAndUpdate(
    { _id: userId, role: banned ? ROLE.user : ROLE.banned },
    { $set: { role }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  )
    .select("role")
    .lean()
  if (!updated) {
    const existing = await UserModel.findById(userId).select("role").lean()
    if (!existing) throw new HttpError(404, "User not found.")
    if (existing.role === ROLE.admin) throw new HttpError(403, "Cannot ban an administrator.")
    if (existing.role !== role) throw new HttpError(409, "User status changed. Please refresh.")
  }
  return {
    success: true,
    role,
    message: banned ? "User has been banned." : "User has been unbanned.",
  }
}
