import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"

const rateLimitSchema = new Schema(
  {
    _id: { type: String, required: true },
    hits: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
)

rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

type RateLimit = InferSchemaType<typeof rateLimitSchema>

export const RateLimitModel =
  (mongoose.models.RateLimit as Model<RateLimit> | undefined) ??
  mongoose.model<RateLimit>("RateLimit", rateLimitSchema)
