# mikereese.dev

My personal portfolio site, built in Rust for both people and AI agents. Node is used only for Cloudflare's `wrangler` CLI.

## What it serves

- **Horology OS interface:** An interactive systems schematic paired with a Midnight-Cobalt proof inspector, a linear Editorial View (`L`), and a keyboard command palette (`Cmd+K` / `Ctrl+K`), built with upright Newsreader, Schibsted Grotesk, and Azeret Mono typography.
- **Role-track doors (`/tracks/*`):** Five audience-routed entry pages (`agents`, `fde`, `devprod`, `gtm`, `devrel`) generated from `content/tracks/*.toml`. Each page lists verified proof points, candid honest gaps, three lead projects, interactive demos, and a Markdown dossier (`/tracks/<slug>.md`).
- **Interactive browser demos (`/demos/*`):** Zero-sign-in deterministic tools you can run in 60 seconds:
  - `/demos/inference/`: CS-4 vs GB300 calculated roofline explorer paired with measured RTX 5060 Ti TensorRT-LLM trace replays.
  - `/demos/eval-lab/`: Interactive G001 coding-agent evaluation lab with threshold sliders, aggregation toggles, and a p-hacking simulator against the measured replicate noise floor (`pooled_sd = 0.0301`).
  - `/demos/merge-train/`: Rust-WASM `O(log B)` speculative merge-train bisection, `LocalCi.tla` mutation counterexamples, and live Ed25519 receipt tamper checks.
  - `/work/storefront-fitment-filter/#bloom-demo`: In-browser Bloom filter fitment probe over 5,000+ equipment configurations.
- **Executable MCP server at `/mcp`:** Sixteen typed JSON-RPC 2.0 tools defined once in `mcp/server.json` and executed in a Cloudflare Worker compiled to WebAssembly. Fifteen tools are read-only, including four live Rust-WASM proof tools (`verify_ci_receipt`, `simulate_merge_train`, `query_eval_evidence`, `assess_role_fit`) and two track tools (`list_tracks`, `get_track`). `contact_me` stores recruiter messages in D1 and emails Mike, retrying failed sends automatically.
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
