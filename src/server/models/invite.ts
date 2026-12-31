import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"

const inviteSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ownedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    usedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

inviteSchema.index({ createdAt: -1, _id: -1 })
inviteSchema.index({ ownedBy: 1, usedAt: 1, createdAt: -1, _id: -1 })
inviteSchema.index({ usedBy: 1 }, { partialFilterExpression: { usedBy: { $type: "objectId" } } })

export type Invite = InferSchemaType<typeof inviteSchema> & { _id: mongoose.Types.ObjectId }

export const InviteModel =
  (mongoose.models.Invite as Model<Invite> | undefined) ??
  mongoose.model<Invite>("Invite", inviteSchema)
