// Renders each diagram page to static/img/<name>.png at 2x, and refuses to save any image
// whose fit check (diagram.js) found a problem. Needs Playwright with Chromium:
//   NODE_PATH=<dir holding playwright> node diagrams/render.cjs [name ...]
// With no names, it renders every page.
const path = require("path");
const { chromium } = require("playwright");

const all = ["harness-arms", "harness-mounts", "loop-harness-work", "loop-harness-telemetry",
  "telos-ontology", "telos-operation", "telos-parity",
  "compat-journey", "compat-vehicle-sets", "compat-paired", "compat-recompute", "compat-storage"];
const pages = process.argv.length > 2 ? process.argv.slice(2) : all;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 });
  let failed = false;
  for (const name of pages) {
    await page.goto("file://" + path.join(__dirname, name + ".html"));
    await page.waitForSelector("body[data-ready]");
    const problems = await page.evaluate(() => window.diagramProblems);
    if (problems.length) {
      failed = true;
      console.error(`${name}: not saved\n  ${problems.join("\n  ")}`);
      continue;
    }
    const out = path.join(__dirname, "..", "static", "img", name + ".png");
    await page.locator(".fig").screenshot({ path: out });
    console.log(`${name}: ${path.relative(process.cwd(), out)}`);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
