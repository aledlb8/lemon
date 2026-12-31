import { createHash } from "node:crypto"
import { MAX_FILE_SIZE } from "@/lib/media"
import { readBytes } from "@/server/http/body"
import { HttpError } from "@/server/http/errors"
import { type Media, MediaModel } from "@/server/models/media"
import { deletePublicBlob, readBlob, readPrivateBlob, type StoredFile, writeBlob } from "./storage"

type MigrationMode = "report" | "copy" | "cleanup"

function checksum(data: Buffer) {
  return createHash("sha256").update(data).digest("hex")
}

async function contents(stream: ReadableStream<Uint8Array>, size: number) {
  if (size > MAX_FILE_SIZE) throw new Error("Unexpected file size")
  const data = await readBytes(stream, size)
  if (data.byteLength !== size) throw new Error("Size verification failed")
  return data
}

async function readSource(file: StoredFile, size: number) {
  const { stream } = await readBlob(file)
  return contents(stream, size)
}

async function verifyDestination(pathname: string, size: number, expected: string) {
  const blob = await readPrivateBlob(pathname, { fresh: true })
  if (!blob) return null
  if (blob.statusCode !== 200 || checksum(await contents(blob.stream, size)) !== expected) {
    throw new Error("Private copy failed verification")
  }
  return blob.blob.url
}

async function copyFile(media: Media) {
  const original = await readSource(media, media.size)
  const expected = checksum(original)
  const verify = () => verifyDestination(media.blobPathname, media.size, expected)

  // A previous run may have finished the write but not the MongoDB update.
  let privateUrl = await verify()
  if (!privateUrl) {
    await writeBlob(media.blobPathname, original, media.contentType)
    privateUrl = await verify()
  }
  if (!privateUrl) throw new Error("Private copy is missing")

  const result = await MediaModel.updateOne(
    { _id: media._id, blobUrl: media.blobUrl, storage: null },
    {
      $set: {
        storage: "private",
        blobUrl: privateUrl,
        legacyBlobUrl: media.blobUrl,
        legacyChecksum: expected,
      },
    },
  )
  if (!result.modifiedCount) throw new Error("The media record changed during migration")
}

async function cleanUpFile(media: Media) {
  const { legacyBlobUrl, legacyChecksum, blobPathname, size } = media
  if (!legacyBlobUrl || !legacyChecksum || media.storage !== "private") {
    throw new Error("No verified copy")
  }
  if (!(await verifyDestination(blobPathname, size, legacyChecksum))) {
    throw new Error("Private copy is missing")
  }

  // Recheck the source before deletion. A 404 can mean the previous run stopped
  // after deleting the public blob and before clearing the migration marker.
  const source = await readSource({ blobUrl: legacyBlobUrl, blobPathname }, size).catch(
    (error: unknown) => {
      if (error instanceof HttpError && error.status === 404) return null
      throw error
    },
  )
  if (source && checksum(source) !== legacyChecksum) throw new Error("Public file changed")
  await deletePublicBlob(legacyBlobUrl, blobPathname)
  const result = await MediaModel.updateOne(
    { _id: media._id, legacyBlobUrl, legacyChecksum },
    { $unset: { legacyBlobUrl: 1, legacyChecksum: 1 } },
  )
  if (!result.modifiedCount) throw new Error("The media record changed during cleanup")
}

function publicStorePattern(sourceStore: string) {
  const id = /^store_([a-z0-9]+)$/i.exec(sourceStore)?.[1]
  if (!id) throw new Error("Invalid source store ID.")
  return new RegExp(`^https://${id}\\.public\\.blob\\.vercel-storage\\.com/`, "i")
}

export async function migrateMedia(mode: MigrationMode, sourceStore?: string) {
  const pattern = sourceStore === undefined ? undefined : publicStorePattern(sourceStore)
  const oldStore = { storage: null, ...(pattern && { blobUrl: pattern }) }
  const pending = {
    storage: "private",
    legacyBlobUrl: pattern ?? { $type: "string" as const },
  } as const
  const summary = { copied: 0, cleaned: 0, failed: 0 }
  if (mode !== "report") {
    const cursor = MediaModel.find(mode === "copy" ? oldStore : pending)
      .lean()
      .cursor()
    for await (const file of cursor) {
      try {
        if (mode === "copy") {
          await copyFile(file)
          summary.copied++
        } else {
          await cleanUpFile(file)
          summary.cleaned++
        }
      } catch (error) {
        console.error(
          "Migration failed for",
          file._id.toString(),
          error instanceof Error ? error.name : "UnknownError",
        )
        summary.failed++
      }
    }
  }
  const [remaining, pendingCleanup, privateWithPublicSource] = await Promise.all([
    MediaModel.countDocuments(oldStore),
    MediaModel.countDocuments(pending),
    MediaModel.countDocuments({ visibility: "private", $or: [oldStore, pending] }),
  ])
  return { ...summary, remaining, pendingCleanup, privateWithPublicSource }
}
