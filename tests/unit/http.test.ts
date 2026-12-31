import assert from "node:assert/strict"
import test from "node:test"
import { readBody, readJson } from "@/server/http/body"
import { appOrigin, checkOrigin } from "@/server/http/origin"
import { clientIp } from "@/server/http/rate-limit"
import { json, route } from "@/server/http/route"
import { loginSchema } from "@/server/validation"

const url = "https://lemon.example/api/user/password"

test("configured origin is canonical and forwarded headers cannot override it", () => {
  process.env.APP_ORIGIN = "https://lemon.example:443/"
  const headers = {
    "x-forwarded-host": "ignored.example",
    "x-forwarded-proto": "http",
    origin: "https://lemon.example",
  }
  assert.equal(appOrigin(), "https://lemon.example")
  assert.doesNotThrow(() => checkOrigin(new Request(url, { headers })))
  for (const origin of ["null", "http://lemon.example", "https://other.example", "invalid"]) {
    assert.throws(() => checkOrigin(new Request(url, { headers: { ...headers, origin } })), {
      status: 403,
    })
  }
  assert.throws(
    () => checkOrigin(new Request(url, { headers: { "sec-fetch-site": "cross-site" } })),
    { status: 403 },
  )
  assert.doesNotThrow(() => checkOrigin(new Request(url)))
  for (const invalid of [
    "ftp://lemon.example",
    "https://user:pass@lemon.example",
    "http://lemon.example/path",
  ]) {
    process.env.APP_ORIGIN = invalid
    assert.throws(appOrigin)
  }
})

test("Vercel production links use the stable domain while previews keep their deployment URL", () => {
  delete process.env.APP_ORIGIN
  delete process.env.NEXT_PUBLIC_APP_URL
  delete process.env.NEXT_PUBLIC_BASE_URL
  process.env.VERCEL_URL = "lemon-release.vercel.app"
  process.env.VERCEL_PROJECT_PRODUCTION_URL = "lemon.example"
  process.env.VERCEL_ENV = "production"
  assert.equal(appOrigin(), "https://lemon.example")
  process.env.VERCEL_ENV = "preview"
  assert.equal(appOrigin(), "https://lemon-release.vercel.app")
  process.env.APP_ORIGIN = "https://staging.example"
  assert.equal(appOrigin(), "https://staging.example")
  delete process.env.VERCEL_ENV
  delete process.env.VERCEL_URL
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL
})

test("only use an IP header when the deployment has configured a trusted proxy", () => {
  delete process.env.VERCEL
  delete process.env.TRUSTED_IP_HEADER
  const request = new Request(url, { headers: { "x-forwarded-for": "192.0.2.10, 192.0.2.1" } })
  assert.equal(clientIp(request), "shared")
  process.env.TRUSTED_IP_HEADER = "x-forwarded-for"
  assert.equal(clientIp(request), "192.0.2.10")
  assert.equal(clientIp(new Request(url, { headers: { "x-forwarded-for": "invalid" } })), "shared")
})

test("the body size cap applies both with and without a declared content length", async () => {
  const request = (body: string, headers?: HeadersInit) =>
    new Request(url, { method: "POST", body, headers })
  assert.equal((await readBody(request("body"), 4)).toString(), "body")
  await assert.rejects(readBody(request("body"), 3), { status: 413 })
  await assert.rejects(readBody(request("body", { "content-length": "100" }), 4), { status: 413 })
  await assert.rejects(readJson(request("{"), loginSchema), { status: 400 })
  await assert.rejects(readJson(request("null"), loginSchema), { status: 400 })
  await assert.rejects(readJson(request(" ".repeat(16385)), loginSchema), { status: 413 })
})

test("mutation origin checks run before handlers and all JSON replies are private", async () => {
  process.env.APP_ORIGIN = "https://lemon.example"
  let ran = false
  const handler = route(async () => {
    ran = true
    return json({ ok: true })
  })
  const blocked = await handler(
    new Request(url, { method: "DELETE", headers: { origin: "https://other.example" } }),
    {},
  )
  assert.equal(blocked.status, 403)
  assert.equal(ran, false)
  const success = await handler(
    new Request(url, { method: "POST", headers: { origin: "https://lemon.example" } }),
    {},
  )
  assert.equal(ran, true)
  for (const response of [blocked, success])
    assert.equal(response.headers.get("cache-control"), "private, no-store")
})
