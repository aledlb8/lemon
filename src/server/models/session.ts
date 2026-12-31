import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    version: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
)

// Early installations have a plain ascending expiresAt index. A distinct
// key pattern lets new sessions expire without replacing that index or
// retroactively deleting historical records during an upgrade.
sessionSchema.index(
  { expiresAt: -1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: { version: { $exists: true } },
  },
)

type Session = InferSchemaType<typeof sessionSchema>

export const SessionModel =
  (mongoose.models.Session as Model<Session> | undefined) ??
  mongoose.model<Session>("Session", sessionSchema)
