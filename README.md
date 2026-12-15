# mikereese.dev

Rust builds the portfolio and serves the Model Context Protocol endpoint through a Cloudflare Worker. Each case study links to working examples or source evidence. The résumé links directly to those pages and their charts.

## What it serves

- The home page opens with the Attachments King storefront and the Matchpoint compatibility graph. The same components power the [full fitment demo](https://mikereese.dev/demos/fitment/).
- [Demos](https://mikereese.dev/tracks/devrel/) groups experiments by topic. The inference viewer uses sample traces. The Command Center uses sample accounts.
- [Self-study](https://mikereese.dev/#self-study) includes two searchable course plans. The build reads the topic lists, progress and public filenames from `data/courses/`. It needs no access to private notebooks.
- [Methodology](https://mikereese.dev/methodology/) explains how I chose the material and how I plan to evaluate it.
- The Worker serves `/mcp`. The tool definitions live in `mcp/server.json`. The contact tool records requests in D1 and emails a notification.
- **Machine-readable exports:** `llms.txt`, `llms-full.txt`, a `.md` copy of every page, `resume.json` in JSON Resume v1.0.0 format, Schema.org JSON-LD in every HTML page, and `data/site.json`.
- **One-command Docker proof container (`docker/local-ci-proof/`):** Runs real `everystate` model checking on `LocalCi.tla` (11 safety invariants catching 17 of 17 injected mutations) and strict Ed25519 deploy receipt verification with 1-byte tamper rejection.

## Layout

| Path | What it holds |
|---|---|
| `content/` | `profile.toml`, project write-ups (`work/`), experiment groups (`experiments/<group>/`), self-study notes (`self-study/`), and role-track definitions (`tracks/*.toml`) |
| `demos/` | Standalone browser demos copied into `dist/demos/` (`inference/`, `eval-lab/`, `merge-train/`) |
| `docker/local-ci-proof/` | Self-contained Docker image for `verify-all`, `verify-tla`, and `verify-receipt` checks |
| `data/experiments/` | Exported experiment measurements (`G001.json`) that drive charts, tables, `/demos/eval-lab/`, and `query_eval_evidence` |
| `mcp/server.json` | Single source of truth for the 16 MCP tool schemas and server instructions |
| `templates/`, `static/` | MiniJinja HTML templates (`base.html`, `home.html`, `page.html`, `track.html`, `agents.html`), Horology OS tokens, and styles |
| `migrations/` | Cloudflare D1 schema for `contact_me` requests |
| `crates/site-core` | Shared types, MCP JSON-RPC handler, argument validation, search, and pure-Rust proof logic (native and `wasm32-unknown-unknown`) |
| `crates/site-build` | Static site generator that validates content and writes `dist/` |
| `crates/site-worker` | Cloudflare Worker (WebAssembly) serving `dist/` and `/mcp` |
| `crates/merge-train-wasm` | WebAssembly module powering the browser merge-train and Ed25519 demo |
| `crates/mcp-check` | End-to-end verifier using the official Rust MCP client |

The build reads the five project sections in Markdown. `templates/work-navigation.toml` sets their public headings, fragment IDs and jump links. Keep the linked IDs stable when changing a heading. The public PDF belongs at `static/resume/Mike_Reese_Master_Resume.pdf` and uses absolute HTTPS links. Keep editable copies and private reviews outside the site.

## Local development

```sh
npm install        # once: installs Cloudflare wrangler
npm run dev        # http://localhost:8787, rebuilds on save
```

`npm run dev` builds into `dist-dev/` with localhost URLs, runs the Worker against a local D1 database, and rebuilds when files in `content/`, `templates/`, `static/`, `data/`, or `mcp/` change. Production builds write to `dist/`.

Connect an MCP client to your local server:

```sh
claude mcp add --transport http mike-reese-local http://localhost:8787/mcp
npm run check -- http://localhost:8787/mcp --contact
```

Run the local verification suite:

```sh
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test
cargo build -p site-worker --target wasm32-unknown-unknown
cargo build -p merge-train-wasm --target wasm32-unknown-unknown --release
cargo run -p site-build -- build --release
```

Run the standalone `local-ci-proof` container:

```sh
docker build -t local-ci-proof docker/local-ci-proof
docker run --rm local-ci-proof verify-all
```

`[[confirm: value]]` marks any unconfirmed draft value. Drafts render highlighted in dev builds, and `build --release` fails while any remain.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main`, pull requests, and manual dispatches on `ubuntu-latest`. It checks formatting (`cargo fmt --check`), Clippy (`cargo clippy --workspace --all-targets -- -D warnings`), native tests (`cargo test`), both WebAssembly builds (`site-worker` and `merge-train-wasm`), and a full release site build (`cargo run -p site-build -- build --release`). It needs no repository secrets, so forks run the same checks.

## Deploy to Cloudflare

1. Add the domain in Cloudflare and sign in with `npx wrangler login`.
2. Create the D1 database (`cd crates/site-worker && npx wrangler d1 create mike-reese-site`) and set `database_id` in `wrangler.jsonc`.
3. Verify the destination address and onboard the sending domain in Cloudflare Email Service.
4. Set `CONTACT_SALT` and `CONTACT_FROM` with `npx wrangler secret put`.
5. Set `site.url` in `content/profile.toml`, confirm all draft markers, and run `npm run deploy`.
6. Attach the custom domain to the `mike-reese-site` Worker and allow AI crawlers in Cloudflare AI Crawl Control.
7. Send a test `contact_me` call and inspect status with `npm run contacts` or `npm run contacts:pending`.
