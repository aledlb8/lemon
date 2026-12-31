export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers?: HeadersInit,
  ) {
    super(message)
    this.name = "HttpError"
  }
}

export function isDuplicateKey(error: unknown) {
  return error instanceof Error && "code" in error && error.code === 11000
}
