# Working on Lemon

The app uses the Next.js App Router, React server components and a Node.js runtime.
MongoDB holds account and file metadata. Vercel Blob holds the bytes.

## Where changes belong

| Directory                 | Responsibility                                                               |
| ------------------------- | ---------------------------------------------------------------------------- |
| `src/app`                 | Routes, layouts, metadata, redirects and HTTP adapters.                      |
| `src/server/auth`         | Account operations, password compatibility, tokens and sessions.             |
| `src/server/admin`        | Invitation issuance, user listings and moderation.                           |
| `src/server/media`        | Access decisions, queries, uploads, storage, migration and delivery.         |
| `src/server/http`         | Origin checks, payload limits, typed HTTP errors, responses and rate limits. |
| `src/server/models`       | Mongoose schemas and indexes.                                                |
| `src/features`            | UI for each product area. Keep state near the control that owns it.          |
| `src/components/ui`       | Reusable controls with accessible names, focus and keyboard behavior.        |
| `src/lib` and `src/hooks` | Data contracts, small shared helpers and client interactions.                |
| `scripts`                 | Explicit administrative operations.                                          |
| `tests`                   | Unit, integration and browser suites plus local fixtures.                    |

Server pages call the domain functions directly. They pass serializable projections into
interactive components. Keep Mongoose documents, hashes, storage paths and server credentials
inside the server boundary. Use `"use client"` at the point that needs browser APIs or state.

## Request lifecycle

- Wrap route handlers with `route`. It checks browser origins on mutations, turns expected
  errors into JSON and keeps unexpected error details out of responses. Use `readJson` with
  a schema for JSON bodies. It enforces a byte limit even without a content length.
- Resolve an account with `requireUser` or `requireAdmin` for the API and `pageUser` for page
  redirects. Session tokens are stored as hashes. Sessions expire after 30 days. Expiry is
  checked on reads independently of MongoDB TTL cleanup.
- Keep credentials out of query strings, logs and public projections. Only return a raw upload
  key at creation or rotation. See [password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
  for the Argon2id parameters.
- MongoDB rate counters use a digest of the operation, time window and identity. They work
  across server instances. `429` responses include `Retry-After`. Self-hosted proxies should
  overwrite the configured IP header before forwarding requests.
- Lists use one-based pages and break sorting ties by ID. Project only fields required by
  the view. Batch user lookups per page and compute account-wide statistics independently of
  the displayed page.

## Data integrity

A registration conditionally claims a still-unused invite. On a replica set or sharded cluster
the claim and user creation share a transaction. Standalone MongoDB releases a claim after a
known duplicate or validation failure. With an ambiguous write result, check the user referenced
by the invite before manually reopening it. See [MongoDB write atomicity](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/).

Password changes and suspension transitions increment the account session version. Every
session must match it. Concurrent key rotation checks the previous hash before replacing it.
Removal of an invitation requires it to remain unused at deletion time.

## File lifecycle

1. `POST /api/upload` checks rate limits and authenticates the upload key. Header-based requests
   authenticate before the multipart body is read. The multipart envelope has a bounded allowance
   above the file size limit. Browser uploads and Studio saves use the authenticated session
   at `POST /api/media`. Both paths converge at the same validation, detection and storage code.
2. The server detects content type from bytes, writes a randomized path to the private store
   and creates a media record. A failed database insert triggers a compensating delete. Investigate
   an `Orphaned upload` log by checking that path against MongoDB before manual cleanup.
3. Public profiles filter on `visibility`. Owners and administrators can view and manage private
   files. Public files are readable through Lemon without a session. Delivery checks permissions
   on each request, including previews, social images and byte ranges.
4. Supported raster images have bounded WebP thumbnails. Supported videos can use byte ranges.
   Unknown formats and active documents are download-only. Authenticated content bypasses shared
   image optimization and is served with `no-store`.
5. Deletion removes stored objects before metadata. The [upgrade guide](upgrade.md) covers
   legacy objects, verification and recovery.

## Libraries, collections and Studio

- `src/lib/library.ts` defines filter URLs, selection limits and the owner-only projection.
  `listLibrary` scopes every search to the account and treats search terms as literal text.
  The public gallery and file pages use `mediaInfo`. Keep personal notes, tags and stars out
  of those responses, even when a public item belongs to a shared collection.
- The collections API verifies membership against the owner before writes. An atomic set union
  enforces the size limit even when two devices add files concurrently. File deletion pulls
  membership references. Collection deletion never removes media.
- A collection link identifies a live view. Every visit resolves the token against an active
  account and queries only the owner's current public members. Revocation clears the token
  and re-enabling generates a different one. Public file URLs retain their own visibility rules.
- Studio accepts a known postcard, an authorized media ID or a local image. Its canvas uses
  normalized source coordinates to keep marks aligned across aspect ratios and preview scales.
  Exports render at a bounded size into a fresh PNG. Saving an edit explicitly selects private
  visibility. ZIP downloads read the existing download endpoints sequentially in the browser.
  No server-side archive or public object URL is created.

## Verification

Use `bun run check` during development. Add a focused test for each behavior change. Use
`bun run test:integration` for concurrency, schema, migration and storage changes. For changes
that affect routes or UI, run `bun run build` and `bun run test:e2e`. The browser suite uses
a temporary database, loopback server and local Blob simulator. It also checks mobile layouts
and runs axe on key pages. CI runs the suite in Chromium, Firefox and WebKit. WebKit
uses HTTPS for account operations so the browser sends Secure cookies. Public video
tests use an anonymous browser on loopback HTTP because the media loader can reject
local certificates. The [README](../README.md) lists installation prerequisites.
