import mongoose from "mongoose"

declare global {
  var lemonMongo: Promise<typeof mongoose> | undefined
}

export async function dbConnect() {
  if (mongoose.connection.readyState === 1) return mongoose
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("MONGODB_URI is not set")

  // Share only in-flight work. A transient failure must not poison later requests.
  globalThis.lemonMongo ??= mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
      // In production db:indexes runs once before the release gets traffic.
      ...(process.env.NODE_ENV === "production" && { autoIndex: false }),
    })
    .finally(() => {
      globalThis.lemonMongo = undefined
    })
  return globalThis.lemonMongo
}
