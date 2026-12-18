const { strict: assert } = require("node:assert");
const { createHash } = require("node:crypto");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const { request } = require("node:http");
const { resolve } = require("node:path");
const { text } = require("node:stream/consumers");
const { test } = require("node:test");
const { Miniflare, convertV4MiniflareOptions } = require("miniflare");
const { unstable_getMiniflareWorkerOptions } = require("wrangler");

test("the local Worker isolates observations from assets, MCP and contacts", async (t) => {
  const root = resolve(__dirname, "../../..");
  const read = (path) => readFileSync(resolve(root, path), "utf8");
  const release = JSON.parse(read(".wrangler/dist.release.json"));
  const { main, workerOptions } = unstable_getMiniflareWorkerOptions(resolve(__dirname, "../wrangler.jsonc"));
  const namespace = Buffer.alloc(32, 9);
  const build = resolve(__dirname, "../build");
  const options = (bindings) =>
    convertV4MiniflareOptions({
      ...workerOptions,
      cf: false,
      modulesRules: undefined,
      modulesRoot: build,
      modules: [
        { type: "ESModule", path: main },
        { type: "ESModule", path: resolve(build, "index.js") },
        { type: "CompiledWasm", path: resolve(build, "index_bg.wasm") },
      ],
      bindings,
      d1Databases: ["DB"],
    });
  const mf = new Miniflare(options({ OBSERVE_NAMESPACE: namespace.toString("hex") }));
  t.after(() => mf.dispose());
  const origin = "https://mikereese.dev";
  const send = async (path, method, headers, body) => {
    const req = request(new URL(path, await mf.ready), { method, headers });
    const received = once(req, "response");
    req.end(body);
    const [response] = await received;
    assert.equal(response.headers["access-control-allow-origin"], undefined);
    assert.equal(response.headers["cache-control"], "no-store");
    return response;
  };
  const sameOrigin = { "Sec-Fetch-Site": "same-origin" };
  const checkRelease = async (status, { base = origin, method = "GET", headers = sameOrigin, query = "" } = {}) => {
    const path = "/__lifeos/release" + query;
    const response = await send(path, method, {
      Host: new URL(base).host,
      "MF-Original-URL": base + path,
      ...headers,
    });
    assert.equal(response.statusCode, status);
    assert.equal(response.headers["set-cookie"], undefined);
    const body = await text(response);
    if (status === 200) {
      assert.match(response.headers["content-type"], /^application\/json/);
      assert.deepEqual(JSON.parse(body), {
        release: release.digest,
        pdf: "/static/resume/Mike_Reese_Master_Resume.pdf",
      });
    } else {
      if (status === 405) assert.equal(response.headers.allow, "GET");
      assert.equal(body, "");
    }
  };
  await checkRelease(200);
  await checkRelease(200, { headers: { ...sameOrigin, Origin: origin } });
  await checkRelease(200, { base: "https://www.mikereese.dev" });
  await checkRelease(200, { base: "http://localhost:8787" });
  await checkRelease(403, { base: "https://other.example" });
  await checkRelease(403, { query: "?extra=1" });
  for (const headers of [
    {},
    { "Sec-Fetch-Site": "cross-site" },
    { "Sec-Fetch-Site": "same-site" },
    { ...sameOrigin, Origin: "https://other.example" },
    { ...sameOrigin, Host: "www.mikereese.dev" },
    { ...sameOrigin, Cookie: "id=x" },
    { ...sameOrigin, Authorization: "Bearer x" },
  ]) {
    await checkRelease(403, { headers });
  }
  for (const method of ["POST", "HEAD", "OPTIONS"]) {
    await checkRelease(405, { method });
  }
  const endpoint = "/__lifeos/observe";
  const headers = {
    Host: "mikereese.dev",
    "MF-Original-URL": origin + endpoint,
    Origin: origin,
    "Sec-Fetch-Site": "same-origin",
    "X-LifeOS-Site": "1",
    "Content-Type": "application/json",
  };
  const event = {
    release: release.digest,
    page: "/",
    nonce: "ad".repeat(16),
    visit: "be".repeat(16),
    consent: true,
    kind: "resume_click",
    channel: "search",
  };
  const observe = async (body = event, overrides = {}, method = "POST") => {
    const payload = method === "POST" ? JSON.stringify(body) : undefined;
    const response = await send(endpoint, method, { ...headers, ...overrides }, payload);
    assert.equal(await text(response), "");
    return response.statusCode;
  };
  assert.equal(await observe(), 503);
  const home = await mf.dispatchFetch(origin + "/");
  assert.equal(home.status, 200);
  assert.equal(await home.text(), read("dist/index.html"));
  const profile = await mf.dispatchFetch(origin + "/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://other.example" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_profile", arguments: {} },
    }),
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.headers.get("Access-Control-Allow-Origin"), "*");
  const site = JSON.parse(read("dist/data/site.json"));
  assert.deepEqual((await profile.json()).result.structuredContent.profile, site.profile);

  const db = await mf.getD1Database("DB");
  for (const migration of ["0001_contact_requests", "0002_contact_notifications", "0003_site_observations"]) {
    for (const sql of read(`migrations/${migration}.sql`).split(";")) {
      if (sql.trim()) await db.prepare(sql).run();
    }
  }
  assert.equal(await observe(event, {}, "OPTIONS"), 405);
  assert.equal(await observe(event, { Origin: "https://other.example" }), 403);
  assert.equal(await observe(event, { Host: "www.mikereese.dev" }), 403);
  assert.equal(await observe(event, { "X-LifeOS-Site": "" }), 403);
  assert.equal(await observe({ ...event, release: "00".repeat(32) }), 400);
  assert.equal(await observe({ ...event, page: "/private/" }), 400);
  assert.equal(await observe({ ...event, consent: false }), 400);
  assert.equal(await observe("x".repeat(1025)), 413);
  assert.deepEqual(await Promise.all([observe(), observe()]), [204, 204]);
  const rows = async () => (await db.prepare("SELECT * FROM site_observations").all()).results;
  const [first] = await rows();
  const opaque = (prefix, value) =>
    prefix + "_" + createHash("sha256").update(namespace).update(prefix).update(value).digest("hex");
  assert.deepEqual(first, {
    external_id: opaque("evt", event.nonce),
    occurred_at: new Date(first.occurred_at).toISOString(),
    kind: "resume_click",
    path: "/",
    visit_id: opaque("visit", event.visit),
    channel: "search",
    resume_sha256: release.pdf_sha256,
  });
  assert.equal(await observe(), 204);
  assert.equal(await observe({ ...event, channel: "social" }), 409);
  const limit = workerOptions.ratelimits.OBSERVE_LIMIT.simple.limit;
  const burst = await Promise.all(Array.from({ length: limit + 1 }, () => observe()));
  assert.ok(burst.includes(429));
  assert.ok(burst.every((status) => status === 204 || status === 429));
  assert.deepEqual(await rows(), [first]);
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM contact_requests").first("n"), 0);
  for (const bindings of [{}, { OBSERVE_NAMESPACE: "ff".repeat(31) }]) {
    await mf.setOptions(options(bindings));
    await checkRelease(200);
    assert.equal(await observe(), 503);
  }
});
