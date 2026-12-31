import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"
import { ROLE, VISIBILITIES } from "@/lib/contracts"

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    uploadKeyHash: { type: String, default: null },
    role: { type: Number, enum: Object.values(ROLE), default: ROLE.user, required: true },
    sessionVersion: { type: Number, default: 0 },
    settings: {
      defaultVisibility: { type: String, enum: VISIBILITIES, default: "public", required: true },
    },
  },
  { timestamps: true },
)

userSchema.index(
  { uploadKeyHash: 1 },
  {
    unique: true,
    partialFilterExpression: { uploadKeyHash: { $type: "string" } },
  },
)
userSchema.index({ createdAt: -1, _id: -1 })

export type User = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId }

export const UserModel =
  (mongoose.models.User as Model<User> | undefined) ?? mongoose.model<User>("User", userSchema)
