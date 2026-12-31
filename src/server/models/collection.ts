import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"
import { COLLECTION_COLORS, type CollectionColor } from "@/lib/library"

// Membership and link revocation are single-document operations. Files keep
// their own visibility, even when they belong to more than one collection.
const collectionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, maxlength: 60, trim: true },
    description: { type: String, default: "", maxlength: 240 },
    color: {
      type: String,
      enum: Object.keys(COLLECTION_COLORS) as CollectionColor[],
      required: true,
    },
    mediaIds: { type: [{ type: Schema.Types.ObjectId, ref: "Media" }], default: [] },
    shareToken: { type: String },
  },
  { timestamps: true },
)

collectionSchema.index({ userId: 1, updatedAt: -1, _id: -1 })
collectionSchema.index({ userId: 1, mediaIds: 1 })
collectionSchema.index(
  { shareToken: 1 },
  {
    unique: true,
    partialFilterExpression: { shareToken: { $type: "string" } },
  },
)

export type Collection = InferSchemaType<typeof collectionSchema> & { _id: mongoose.Types.ObjectId }

export const CollectionModel =
  (mongoose.models.Collection as Model<Collection> | undefined) ??
  mongoose.model<Collection>("Collection", collectionSchema)
