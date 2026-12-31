import type { Types } from "mongoose"
import { type AdminInvite, type InviteItem, ROLE } from "@/lib/contracts"
import { generateInviteCode } from "@/server/auth/tokens"
import { HttpError } from "@/server/http/errors"
import { type Invite, InviteModel } from "@/server/models/invite"
import { UserModel } from "@/server/models/user"
import { newestFirst, offset, paginate } from "@/server/pagination"

function inviteInfo(invite: Pick<Invite, "_id" | "code" | "createdAt">): InviteItem {
  return { id: invite._id.toString(), code: invite.code, createdAt: invite.createdAt.toISOString() }
}

export async function listInvites(page: number) {
  const [counts] = await InviteModel.aggregate<{ total: number; unused: number; gifted: number }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        unused: { $sum: { $cond: [{ $ifNull: ["$usedAt", false] }, 0, 1] } },
        gifted: { $sum: { $cond: [{ $ifNull: ["$ownedBy", false] }, 1, 0] } },
      },
    },
  ])
  const { total, unused, gifted } = counts ?? { total: 0, unused: 0, gifted: 0 }
  const pagination = paginate(page, 100, total)
  const rows = await InviteModel.find()
    .sort(newestFirst)
    .skip(offset(pagination))
    .limit(pagination.pageSize)
    .lean()
  const ids = rows.flatMap((row) => [row.usedBy, row.ownedBy]).filter((id) => id != null)
  const recipients = await UserModel.find({ _id: { $in: ids } })
    .select("username")
    .lean()
  const names = new Map(recipients.map((row) => [row._id.toString(), row.username]))
  const invites = rows.map(
    (row): AdminInvite => ({
      ...inviteInfo(row),
      usedAt: row.usedAt?.toISOString() ?? null,
      usedBy: row.usedBy?.toString() ?? null,
      usedByUsername: row.usedBy ? (names.get(row.usedBy.toString()) ?? null) : null,
      ownedByUsername: row.ownedBy ? (names.get(row.ownedBy.toString()) ?? null) : null,
    }),
  )
  return { invites, unused, gifted, pagination }
}

export function unusedInvites(ownedBy: Types.ObjectId) {
  return { ownedBy, usedAt: null, usedBy: null }
}

export async function listOwnInvites(ownerId: Types.ObjectId, page: number) {
  const filter = unusedInvites(ownerId)
  const pagination = paginate(page, 50, await InviteModel.countDocuments(filter))
  const rows = await InviteModel.find(filter)
    .select("code createdAt")
    .sort(newestFirst)
    .skip(offset(pagination))
    .limit(pagination.pageSize)
    .lean()
  return { invites: rows.map(inviteInfo), pagination }
}

function codes(createdBy: Types.ObjectId, ownedBy: Types.ObjectId, count: number) {
  return Array.from({ length: count }, () => ({ code: generateInviteCode(), createdBy, ownedBy }))
}

export async function createInvite(createdBy: Types.ObjectId) {
  return inviteInfo(await InviteModel.create({ code: generateInviteCode(), createdBy }))
}

export async function removeInvite(id: string) {
  const result = await InviteModel.deleteOne({ _id: id, usedBy: null, usedAt: null })
  if (result.deletedCount) return
  if (!(await InviteModel.exists({ _id: id }))) throw new HttpError(404, "Invite not found.")
  throw new HttpError(409, "Cannot delete a used invite.")
}

export async function giftInvites(sender: Types.ObjectId, username: string, count: number) {
  const recipient = await UserModel.findOne({ username, role: { $ne: ROLE.banned } })
    .select("_id")
    .lean()
  if (!recipient) throw new HttpError(404, "Active user not found.")
  const invites = await InviteModel.insertMany(codes(sender, recipient._id, count))
  return {
    success: true,
    invites: invites.map(inviteInfo),
    message: `Gifted ${count} invite${count === 1 ? "" : "s"} to ${username}.`,
  }
}

export async function sendInviteWave(sender: Types.ObjectId, count: number) {
  const users = UserModel.find({ role: { $ne: ROLE.banned }, _id: { $ne: sender } })
    .select("_id")
    .lean()
    .cursor()
  let totalUsers = 0
  // Limit memory and database round trips regardless of the total account count.
  await users.eachAsync(
    async (batch) => {
      await InviteModel.insertMany(batch.flatMap((user) => codes(sender, user._id, count)))
      totalUsers += batch.length
    },
    { batchSize: 100 },
  )
  if (!totalUsers) throw new HttpError(404, "No eligible users found.")
  const totalCreated = totalUsers * count
  return {
    success: true,
    totalUsers,
    invitesPerUser: count,
    totalCreated,
    message: `Created ${totalCreated} invite${totalCreated === 1 ? "" : "s"} for ${totalUsers} user${totalUsers === 1 ? "" : "s"}.`,
  }
}
