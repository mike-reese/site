# site

My personal site: a text-first portfolio that both people and AI agents can read. The build tool and the server are Rust; Node is used only for Cloudflare's deploy CLI.

## What it serves

- **Pages:** the home page, one page per project, one per experiment, and [For agents](/agents/).
- **Files for agents:** `llms.txt`, `llms-full.txt`, a Markdown copy of every page (add `.md`), `resume.json` in JSON Resume format, JSON-LD in every page, and `data/site.json`.
- **An MCP server at `/mcp`:** seven read-only tools, plus `contact_me`, which stores a recruiter's request in D1. Every tool is defined once, in `mcp/server.json`.

## Layout

| Path | What it holds |
|---|---|
| `content/` | `profile.toml`, one Markdown file per project (`work/`) and per experiment (`experiments/`) |
| `data/experiments/` | Numbers exported from the experiment harness. Charts and tables are drawn from these. |
| `mcp/server.json` | The MCP server's name, instructions and tool schemas |
| `templates/`, `static/` | HTML templates and the stylesheet |
| `migrations/` | The D1 schema for contact requests |
| `crates/site-core` | Types, the MCP protocol, search and argument validation, shared by the build and the Worker |
| `crates/site-build` | Builds `dist/`; also exports an experiment from `tracking.db` |
| `crates/site-worker` | The Cloudflare Worker (WebAssembly): serves `dist/` and answers `/mcp` |
| `crates/mcp-check` | Connects with the official Rust MCP client and checks every tool |

## Work on it

```sh
cargo run -p site-build -- build          # writes dist/
cargo test                                 # core and build tests
npm install && npm run dev                 # the Worker at http://localhost:8787 with a local D1
npm run check -- http://localhost:8787/mcp --contact
cargo run -p site-build -- export-experiment E022 --db ~/Work/Code/Personal/telos-experiment-harness/tracking.db
```

`[[confirm: value]]` marks a draft value. Pages show it highlighted, and `build --release` refuses to run while any remain.

## Deploy to Cloudflare

1. Buy the domain and add it to Cloudflare.
2. `npx wrangler login`
3. `cd crates/site-worker && npx wrangler d1 create mike-reese-site`, then put the printed `database_id` in `wrangler.jsonc`.
4. `npx wrangler secret put CONTACT_SALT` and enter a long random string. It salts the sender hash behind the daily contact limit.
5. Set `site.url` in `content/profile.toml` and confirm every draft value.
6. `npm run deploy`
7. Attach the domain to the Worker (Workers → mike-reese-site → Settings → Domains & Routes).
8. In Cloudflare **AI Crawl Control**, allow the AI search and agent crawlers.

Read contact requests with `npm run contacts`.
