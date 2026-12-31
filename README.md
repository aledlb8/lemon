# Lemon

Lemon is an image editor, a personal file library and a way to share curated collections.
Visitors can use Studio and open shared collections. Library accounts require an invitation.
Upload from the browser or connect [ShareX](https://getsharex.com/docs/custom-uploader).

- **Studio** — Open a local image or paste a screenshot. Frame it, annotate it and export a PNG.
- **Library** — Find a file by name, note or tag. Star favorites, filter uploads and organize a selection.
- **Collections** — Share public files through one revocable link. Recipients can review a selection,
  copy individual links or download originals as a ZIP.

Try [Studio](https://lemon-uploader.vercel.app/studio) or explore the
[Italian summer collection](https://lemon-uploader.vercel.app/c/italy).
See the [product guide](docs/product.md) for shortcuts, visibility rules and limits, and
[photo credits](docs/postcards.md) for the sample images.

**Upgrading an existing instance?** Follow the [upgrade guide](docs/upgrade.md) first.
Older versions used a public Blob store, including for uploads marked private in Lemon.

## Run locally

Use Node.js 26 (see [`.nvmrc`](.nvmrc)), Bun 1.5.0, a running MongoDB database and a
[private Vercel Blob store](https://vercel.com/docs/vercel-blob/private-storage).
A local standalone MongoDB instance works for development. A replica set or Atlas gives
registrations multi-document transactions.

1. Run `bun install --frozen-lockfile` from the repository root.
2. Copy [`.env.example`](.env.example) to `.env.local`. Set `MONGODB_URI` with a database
   name, set `BLOB_READ_WRITE_TOKEN` to the private store token and check `APP_ORIGIN`.
3. On a new database, run the following commands in a private terminal.

```sh
bun run db:indexes
bun run admin:create
bun run dev
```

Open [localhost:3000](http://localhost:3000), sign in with the generated password and
change it in **Account overview**. The setup command prints the password once and refuses
to create an account if there is already an administrator. Create an invite under **Invites**
to let someone else register.

## Connect ShareX

1. Save `lemon.sxcu` during registration or open **ShareX settings** and choose **Download config**.
   Keep this file private. It contains your upload key.
2. Import the file in ShareX and select Lemon as your custom image or file uploader.
3. Set your default visibility before uploading. New accounts start with **Public**.
   Changing the default leaves previous files unchanged.

Lemon stores a hash of the key. Generating a new configuration replaces the old key after
confirmation. While a newly generated key is visible in the dialog, downloading the configuration
again reuses it. Update every device after rotation.

To test another client, provide `APP_ORIGIN` and `LEMON_UPLOAD_KEY` in the shell environment
and send a multipart field named `file`.

```sh
curl --fail-with-body -H "X-Upload-Key: $LEMON_UPLOAD_KEY" \
  -F "file=@screenshot.png" "$APP_ORIGIN/api/upload?format=text"
```

The text response is the Lemon file URL. Omit `?format=text` to receive JSON with the file
ID, URL, visibility, name and byte size. `Authorization: Bearer <key>` also works.
The application accepts non-empty files up to 4.5 MiB (4,718,592 bytes). Proxies and
[hosting platforms](https://vercel.com/docs/functions/limitations#request-body-size) can
impose a smaller limit on the entire request, including multipart headers.

## Deploy

Use the Node.js runtime with HTTPS and a stable public origin. Provision the database and
private store, set the environment variables, then run `bun run db:indexes` once per release
before accepting traffic. It creates missing indexes without removing custom ones. For a
new installation, bootstrap the administrator once. Keep these commands out of request handlers
and build logs.

| Variable                        | Purpose                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                   | MongoDB connection string including the database name.                                                                           |
| `APP_ORIGIN`                    | Exact browser-facing origin such as `https://lemon.example.com`. Include the port if needed. Use a single origin without a path. |
| `BLOB_READ_WRITE_TOKEN`         | Server-only token for a new private store. Alternatively, use `BLOB_STORE_ID` with Vercel OIDC.                                  |
| `PRIVATE_BLOB_STORE_ID`         | Private store ID with OIDC when the default Blob connection still serves an old public store.                                    |
| `PRIVATE_BLOB_READ_WRITE_TOKEN` | Optional private token for a second store when OIDC is unavailable.                                                              |
| `TRUSTED_IP_HEADER`             | Optional client IP header. Configure it only when a trusted reverse proxy overwrites it on every request.                        |
| `LEGACY_BLOB_READ_WRITE_TOKEN`  | Temporary token for deletion from an old public store. See [migration](docs/upgrade.md).                                         |

On Vercel, the fallback is `VERCEL_PROJECT_PRODUCTION_URL` in production and `VERCEL_URL`
for previews. For a custom domain, set `APP_ORIGIN` explicitly. Outside Vercel, IP-based limits use a shared bucket unless a trusted header is
configured. Keep private credentials out of `NEXT_PUBLIC_*` variables.

For a self-hosted production server, run `bun run build` followed by `bun run start`.
Terminate HTTPS at the server or a trusted reverse proxy. Preserve cookies and `Range` headers
and respect the application’s `Cache-Control` directives. Smoke-test sign-in, a private upload,
an anonymous access check and a download using a staging store before switching traffic.

## Development

| Command                                            | What it checks                                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `bun run check`                                    | Biome lint and formatting, generated Next.js route types, TypeScript and unit tests.    |
| `bun run format`                                   | Applies formatting, import ordering and safe fixes.                                     |
| `bun run test:integration`                         | MongoDB standalone and replica set, setup scripts, storage and migration behavior.      |
| `bun run build`                                    | Production compilation. Rebuild before browser tests after changing the app.            |
| `bun run playwright install chromium --only-shell` | Installs the browser used by the test suite. Add `--with-deps` on a clean Linux runner. |
| `bun run test:e2e`                                 | Runs Playwright and accessibility checks in Chromium on an isolated production server.  |
| `bun run test:e2e --browser=all`                   | Repeats the suite in Chromium, Firefox and WebKit, as in CI.                            |
| `bun audit`                                        | Checks packages in the lockfile against published advisories.                           |

Tests use temporary local databases and a local Blob HTTP simulator. The first integration
run downloads the MongoDB server binary unless `MONGOMS_SYSTEM_BINARY` points to a compatible
local binary. Browser tests need a production build. No cloud credentials are required.

For all three browsers, install OpenSSL 3 or later on the command path and run
`bun run playwright install --only-shell chromium firefox webkit`. WebKit uses a loopback
HTTPS proxy for authenticated requests. Its temporary certificate stays in memory.
The tests leave the system trust store untouched. The [video samples](tests/fixtures)
are local and contain no user content.

### Review the interface

After building, run `bun run test:e2e tests/e2e/layout.spec.ts --browser=all`.
The layout tests check individual controls, toolbar alignment, preview bounds and
long filenames. They save PNGs under `test-results/layout-*/` for each browser.
Review them at native resolution before releasing a design change. Full-page
screenshots show the overall layout, while dialog screenshots show the viewport.
The next Playwright run replaces the output directory.

See [architecture and conventions](docs/architecture.md) and the
[verification workflow](.github/workflows/ci.yml).
