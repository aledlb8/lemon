# Upgrading an existing Lemon instance

Read this guide before starting the new server against an existing database.
The original uploader wrote every file to a public Vercel Blob store. An old direct
Blob URL can still work even if the Lemon file page requires authentication.

## Prepare the release

1. Back up MongoDB and the original objects together. Verify you can restore them in an
   isolated environment. Record the previous application revision and deployment settings.
2. Install the versions in [`.nvmrc`](../.nvmrc) and [`package.json`](../package.json).
   Run `bun install --frozen-lockfile`, `bun run check` and `bun run build`.
3. Create a **separate private store**. On Vercel, connect it with the `PRIVATE_BLOB`
   prefix and OIDC to supply `PRIVATE_BLOB_STORE_ID`. For self-hosted deployments use
   `PRIVATE_BLOB_READ_WRITE_TOKEN` instead. Keep the existing `BLOB_READ_WRITE_TOKEN`
   connected to the public store during the transition. This preserves deletion of old files
   by authorized users. Use separate stores and credentials for unrelated environments.
4. Set `MONGODB_URI` and the canonical `APP_ORIGIN`. Use HTTPS in production. The origin
   must match the browser URL, including any nonstandard port. The old `NEXT_PUBLIC_APP_URL`
   and `NEXT_PUBLIC_BASE_URL` remain fallbacks. Remove them after moving to `APP_ORIGIN`.
5. Rehearse the copy on an isolated database and private store. Do not give a rehearsal
   access to delete production originals. For the real cutover, pause writes, including
   uploads and media deletion, and take a fresh backup. Avoid mixed versions serving traffic.
6. Run `bun run db:indexes` against the intended database. This adds missing indexes and
   preserves custom indexes. If an index fails, check the collection and MongoDB error code.
   Resolve conflicting index definitions or duplicate values before proceeding. In particular,
   non-null upload key hashes must be unique.

Existing users keep their roles, invitations, file IDs and profile URLs. Skip `admin:create`
if an administrator exists. Existing bcrypt passwords work. Successful logins can upgrade
them to Argon2id. Passwords longer than bcrypt’s 72-byte input limit require an explicit
password change for the upgrade. Changing a password or suspending an account revokes its
previous sessions.

Production index creation runs through `db:indexes`. The new partial TTL index only covers
versioned sessions and can coexist with a legacy ascending `expiresAt` index. Login checks
reject expired sessions regardless of how the database handles old records. Review historical
retention separately if the original installation used a plain index.

## Move files to private storage

Run the commands from the repository root in an environment with the correct database
and store credentials. The migration processes files one at a time and reports counts.
It skips records already completed for the selected phase.

If the database references more than one historical store, add `--source-store store_ABC123`
to every command below, replacing the example with a single source store ID. The counts
and changes will be restricted to that store. Finish with an unfiltered report to identify
unavailable historical sources. Leave their records intact until the originals are recovered.

For CLI operations, use a server token or an OIDC identity authorized for the target store.
Check the environment of the identity as well as the database connection before writing.
Keep the private credentials out of shell history and build logs.

### 1. Inspect

```sh
bun run media:migrate
```

This reads counts only. `remaining` counts records still pointing at the old store.
`pendingCleanup` counts verified private copies that still reference an original.
`privateWithPublicSource` highlights files marked private in Lemon with an old public URL.
A new installation should report zero for all three counts.

### 2. Copy and verify

```sh
bun run media:migrate --apply
bun run media:migrate
```

The command reads each legacy object and checks its size. It writes the same pathname to the
private store, reads it back and verifies its SHA-256 digest before updating MongoDB. It
retains the legacy URL and digest for cleanup. An existing private object must match exactly
to be reused. Mismatches are reported without overwriting the destination.

If `failed` or `remaining` is nonzero, inspect the reported IDs, paths, source availability
and store configuration. Correct the issue and rerun the copy. A nonzero exit code signals
a failure. Keep the backup and original objects until every copy has been verified.

Test public and private file pages, image previews and downloads as an owner and an anonymous
visitor. Verify new uploads using the private store. Lemon warns owners and administrators if a private file still has a public source.
The application blocks a change to private visibility until that source is retired. Old direct URLs can expose content
throughout this phase.

### 3. Retire public originals

**This step deletes data from the old store.** Check the backup and the verified copy first.
Provide the public store token as `LEGACY_BLOB_READ_WRITE_TOKEN` only to the cleanup process.
Keep the private store credentials configured as before.

```sh
bun run media:migrate --apply --delete-public
bun run media:migrate
```

The cleanup phase rechecks the private copy and the original if it is present. It removes
the old object and clears the migration fields. It can resume if interrupted. A missing
source is acceptable here only with a verified private copy. Confirm that `failed`,
`remaining` and `pendingCleanup` are all zero and verify removal in the old store. Check
for unreferenced objects separately. The migration only processes records known to MongoDB.

Remove the temporary cleanup credential, check access again and resume traffic. Keep the
private store connection in place. Disconnect old public credentials only after all users’ data
has moved and the previous release is no longer needed. Cached or downloaded copies
can survive deletion. Treat direct URLs previously shared for sensitive data as exposed.

## Client changes

| Area               | Required change                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Uploads            | Send `X-Upload-Key` or `Authorization: Bearer <key>`. The multipart field `key` still works. Move any `?key=` credential out of the URL and rotate that key.                               |
| ShareX             | Existing header-based configurations keep working. `POST /api/sharex-config` generates a new configuration and invalidates the previous key. `GET` no longer changes credentials.          |
| Account suspension | `POST /api/admin/users/{userId}/ban` accepts JSON `{"banned":true}` or `{"banned":false}`. Repeating the same request preserves the intended state.                                        |
| Lists              | Read `pagination.page`, `pagination.pageSize` and `pagination.total`. Use `?page=2` on media, user invites and admin lists. `GET /api/media` accepts `limit` up to 200 and defaults to 50. |
| Content            | Use `/file/{id}` for sharing and `/api/media/{id}/download` for attachments. Previews are served from `/api/media/{id}/preview`. Direct store URLs are internal.                           |

## Recovery

Before allowing writes, keep the previous release and matching database snapshot available.
A rollback to the old release requires restoring its database and public objects together.
The previous release cannot read the new private store or Argon2id passwords. Once users
have made changes, reconcile new uploads and account updates before restoring any snapshot.
Prefer fixing a failed copy and resuming the migration. Never restore a public copy of
sensitive data without reviewing its exposure.
