const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");
const { digest: release } = require("../../../.wrangler/dist.release.json");

const origin = "https://mikereese.dev";
const pdf = "/static/resume/Mike_Reese_Master_Resume.pdf";
const start = Date.now();
const expiresAt = start + 30 * 60 * 1000;
const id = /^[0-9a-f]{32}$/;
let browser;

test.before(async () => {
  const executablePath = existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined;
  browser = await chromium.launch({ executablePath });
});
test.after(() => browser?.close());

async function openSite(t, { viewport, referer, failure } = {}) {
  const page = await browser.newPage({ viewport, serviceWorkers: "block" });
  const errors = [], requests = [], posts = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.clock.setFixedTime(start);
  await page.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) {
      errors.push(req.url());
      return route.abort();
    }
    if (url.pathname.startsWith("/__lifeos/")) {
      requests.push(req.method() + " " + url.pathname + url.search);
      if (url.pathname === "/__lifeos/release") {
        return route.fulfill(failure === "release" ? { status: 503 } : { json: { release, pdf } });
      }
      posts.push(req);
      return failure === "observe" ? route.abort() : route.fulfill({ status: 204 });
    }
    const path = join(__dirname, "../../../dist", url.pathname, url.pathname.endsWith("/") ? "index.html" : "");
    return route.fulfill({ path, headers: url.pathname === pdf ? { "Content-Disposition": "attachment" } : {} });
  });
  await page.addInitScript(() => {
    window.addEventListener("click", (event) => {
      if (event.target.closest("a[href^='mailto:']")) event.preventDefault();
    });
    const send = window.fetch;
    window.fetch = (url, options) => {
      if (options?.method === "POST") {
        const { mode, credentials, redirect, referrerPolicy, keepalive, cache } = options;
        window.postOptions = { mode, credentials, redirect, referrerPolicy, keepalive, cache };
      }
      return send(url, options);
    };
  });
  await page.goto(origin + "/?private=value#top", { referer });
  const panel = page.getByRole("region", { name: "Optional analytics" });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const link = (name) => page.getByRole("link", { name, exact: true });
  const resume = () => Promise.all([page.waitForEvent("download"), link("Résumé, PDF").click()]);
  const choice = async () => {
    const state = await page.evaluate(() => [document.cookie, { ...localStorage }, { ...sessionStorage }]);
    const raw = state[2]["site-analytics"];
    assert.deepEqual(state, ["", {}, raw === undefined ? {} : { "site-analytics": raw }]);
    return raw && raw !== "off" ? JSON.parse(raw) : raw;
  };
  return { page, panel, button, link, resume, choice, requests, posts };
}

for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }]) {
  test(`no tracking before consent or after declining at ${viewport.width}px`, async (t) => {
    const { page, panel, button, link, choice, requests, resume } = await openSite(t, { viewport });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await panel.isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const box = await panel.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
    const hero = link("See the technology I built");
    const cta = await hero.boundingBox();
    const secondary = await link("See how it works").boundingBox();
    assert.ok(cta.y + cta.height <= box.y && secondary.y + secondary.height <= box.y);
    await link("Email").click();
    assert.equal(await choice(), undefined);
    await button("Decline").click();
    assert.deepEqual(await hero.boundingBox(), cta);
    await page.reload();
    assert.ok(await panel.isHidden());
    await resume();
    assert.equal(await choice(), "off");
    assert.deepEqual(requests, []);
    await button("Analytics preferences").click();
    assert.ok(await panel.isVisible());
  });
}

test("only trusted clicks send anonymous events, across pages until revocation", async (t) => {
  const { page, link, button, choice, requests, posts, resume } = await openSite(t, { referer: "https://www.google.co.uk/?q=private" });
  await button("Accept").click();
  const { visit } = await choice();
  assert.match(visit, id);
  assert.deepEqual(await choice(), { visit, channel: "search", expiresAt });
  await link("Email").evaluate((email) => email.click());
  await resume();
  await link("Demos").click();
  assert.equal(page.url(), origin + "/tracks/devrel/");
  assert.deepEqual(await choice(), { visit, channel: "search", expiresAt });
  await Promise.all([page.waitForRequest(origin + "/__lifeos/observe"), link("Email").click()]);
  assert.deepEqual(await page.evaluate(() => window.postOptions), {
    mode: "same-origin", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", keepalive: true, cache: "no-store",
  });
  await button("Turn off analytics").click();
  assert.equal(await choice(), "off");
  await link("Email").click();
  await resume();
  assert.deepEqual(requests, ["GET /__lifeos/release", "POST /__lifeos/observe", "GET /__lifeos/release", "POST /__lifeos/observe"]);
  for (const [req, kind, path] of [[posts[0], "resume_click", "/"], [posts[1], "contact_click", "/tracks/devrel/"]]) {
    assert.equal(req.headers()["x-lifeos-site"], "1");
    assert.equal(req.headers()["content-type"], "application/json");
    assert.equal(req.headers().referer, undefined);
    const { nonce } = req.postDataJSON();
    assert.match(nonce, id);
    assert.deepEqual(req.postDataJSON(), { consent: true, page: path, release, visit, channel: "search", kind, nonce });
  }
  assert.notEqual(posts[0].postDataJSON().nonce, posts[1].postDataJSON().nonce);
});

for (const [referer, channel] of [
  [undefined, "unattributed"], [origin + "/work/", "unattributed"],
  ["https://news.ycombinator.com/item?id=private", "social"], ["https://notgithub.com/", "referral"],
]) {
  test(`a visit from ${referer ?? "a direct link"} expires after 30 minutes (${channel})`, async (t) => {
    const { page, button, link, choice, requests } = await openSite(t, { referer });
    await button("Accept").click();
    const { visit } = await choice();
    assert.deepEqual(await choice(), { visit, channel, expiresAt });
    await page.clock.setFixedTime(expiresAt);
    await link("Email").click();
    assert.equal(await choice(), undefined);
    assert.deepEqual(requests, ["GET /__lifeos/release"]);
  });
}

test("revocation cancels a click waiting for the release", { timeout: 15000 }, async (t) => {
  const { page, link, button, choice, posts } = await openSite(t);
  const pending = Promise.withResolvers();
  await page.route("**/__lifeos/release", pending.resolve);
  await button("Accept").click();
  const route = await pending.promise;
  await link("Email").click();
  await button("Turn off analytics").click();
  await route.fulfill({ json: { release, pdf } });
  await link("Email").click();
  assert.equal(await choice(), "off");
  assert.deepEqual(posts, []);
});

for (const failure of ["release", "observe"]) {
  test(`${failure} failure allows downloads and navigation`, async (t) => {
    const { page, button, link, resume, posts } = await openSite(t, { failure });
    await button("Accept").click();
    await resume();
    assert.equal(posts.length, failure === "release" ? 0 : 1);
    await link("Demos").click();
    assert.equal(page.url(), origin + "/tracks/devrel/");
  });
}
