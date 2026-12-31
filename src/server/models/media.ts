import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose"

import { VISIBILITIES } from "@/lib/contracts"

const mediaSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    visibility: { type: String, enum: VISIBILITIES, default: "public", required: true },
    originalName: { type: String, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    favorite: { type: Boolean, default: false },
    note: { type: String, default: "" },
    tags: { type: [String], default: [] },
    blobUrl: { type: String, required: true },
    blobPathname: { type: String, required: true },
    // Older records have no storage marker and reference a public Blob store.
    storage: { type: String, enum: ["private"] },
    legacyBlobUrl: { type: String },
    legacyChecksum: { type: String },
  },
  { timestamps: true },
)

mediaSchema.index({ userId: 1, createdAt: -1, _id: -1 })
mediaSchema.index({ userId: 1, visibility: 1, createdAt: -1, _id: -1 })

mediaSchema.index(
  { userId: 1, favorite: 1, createdAt: -1, _id: -1 },
  { partialFilterExpression: { favorite: true } },
)

export type Media = InferSchemaType<typeof mediaSchema> & { _id: mongoose.Types.ObjectId }

export const MediaModel =
  (mongoose.models.Media as Model<Media> | undefined) ?? mongoose.model<Media>("Media", mediaSchema)
