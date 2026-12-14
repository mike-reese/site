# site

My personal site: a text-first portfolio that both people and AI agents can read. The build tool and the server are Rust; Node is used only for Cloudflare's deploy CLI.

## What it serves

- **Pages:** the home page, one page per project, one per experiment, one per self-study track, and [For agents](/agents/).
- **Files for agents:** `llms.txt`, `llms-full.txt`, a Markdown copy of every page (add `.md`), `resume.json` in JSON Resume format, JSON-LD in every page, and `data/site.json`.
- **An MCP server at `/mcp`:** nine read-only tools, plus `contact_me`, which stores a recruiter's request in D1 and emails a notification to Mike. D1 retries failed notifications every five minutes. Every tool is defined once, in `mcp/server.json`.

## Layout

| Path | What it holds |
|---|---|
| `content/` | `profile.toml`, one Markdown file per project (`work/`), one folder per experiment group (`experiments/<group>/`, with `group.toml` and one file per experiment), and one Markdown file per self-study track (`self-study/`) |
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
npm install        # once: Cloudflare's wrangler CLI
npm run dev        # http://localhost:8787, rebuilt on every save
```

`npm run dev` builds into `dist-dev/` with localhost links, runs the Worker with a local D1 database, and rebuilds the site whenever a file in `content/`, `templates/`, `static/`, `data/` or `mcp/` changes. Production builds use `dist/`, so they do not change the pages served by the dev server. Refresh the browser to see a change. A newly added file, such as a new image, is served only after restarting `npm run dev`: wrangler indexes the files when it starts. Rust changes to the Worker rebuild on their own; after changing `site-build` itself, restart `npm run dev`.

Try the MCP server the way a recruiter's agent would:

```sh
claude mcp add --transport http mike-reese-local http://localhost:8787/mcp
npm run check -- http://localhost:8787/mcp --contact     # every tool, with the official Rust MCP client
```

Other commands:

```sh
cargo test                                               # core and build tests
cargo run -p site-build -- build --release               # lists every draft value still to confirm
NODE_PATH=<dir with playwright> node diagrams/render.cjs # redraws the diagrams in static/img; refuses any that don't fit
```

Experiment data comes from the harness, not from this repo. In `telos-experiment-harness`:

```sh
uv run --extra observer python notebooks/export_findings.py notebooks/findings/G001.yaml \
    --out ~/Work/Code/Personal/site/data/experiments/G001.json
```

`[[confirm: value]]` marks a draft value. Pages show it highlighted, and `build --release` refuses to run while any remain.

## Ship it

GitHub Actions (`.github/workflows/site.yml`) runs formatting, lints and tests on pushes to main, pull requests within this repository and manual runs. When deployment is enabled, the event selects the environment.

- A push to `main` builds with `--release` and deploys to production. Drafts block the deploy.
- A pull request from this repository deploys a preview with its own URL, shown in the run summary. Previews show drafts and are not indexed. They use a separate D1 database. A preview contact request may still notify Mike's inbox.

To switch deploys on: finish the Cloudflare steps below, then add the repository secrets `CLOUDFLARE_API_TOKEN` (a token with the "Edit Cloudflare Workers" template plus D1 edit) and `CLOUDFLARE_ACCOUNT_ID`, and set the repository variable `CLOUDFLARE_DEPLOY` to `true`. Forks cannot run jobs on the workstation. Manual runs only run checks.

## Deploy to Cloudflare

1. Buy the domain and add it to Cloudflare.
2. `npx wrangler login`
3. `cd crates/site-worker && npx wrangler d1 create mike-reese-site`, then put the printed `database_id` in `wrangler.jsonc`.
4. In Cloudflare Email Service, add and verify `mike.reese1212@gmail.com` as a **Destination Address**. Onboard the site's domain for **Email Sending**. Cloudflare adds the sending DNS records.
5. `npx wrangler secret put CONTACT_SALT` and enter a long random string. It salts the sender hash behind the daily contact limit.
6. `npx wrangler secret put CONTACT_FROM` and enter an address on the onboarded domain, such as `contact@your-domain`. The destination is fixed to Mike's verified Gmail address in `wrangler.jsonc`. No mailbox is required for this sender; the notification uses the recruiter's address as `Reply-To`.
7. Set `site.url` in `content/profile.toml` and confirm every draft value.
8. `npm run deploy` for the first deploy. After that, pushing to `main` deploys.
9. Attach the domain to the Worker (Workers → mike-reese-site → Settings → Domains & Routes).
10. Send a real `contact_me` request and check that the email arrived, including the spam folder. Check `npm run contacts` for its status.
11. In Cloudflare **AI Crawl Control**, allow the AI search and agent crawlers.

For previews, create `mike-reese-site-preview` in D1 and put its ID in both `wrangler.jsonc` and `wrangler.preview-migrations.jsonc`. Apply its schema with `npx wrangler d1 migrations apply DB --remote --config wrangler.preview-migrations.jsonc`. Set `CONTACT_SALT` and `CONTACT_FROM` in the Previews Base with `npx wrangler preview base-config secret put NAME` for each name. New previews inherit these secrets; existing previews need their own update. Preview deployments use the separate database and the same verified email destination.

Read contact requests with `npm run contacts`. Check `npm run contacts:pending` for delayed notifications. `pending` means another attempt is scheduled; `accepted` means Email Service accepted the send, not that the message appeared in the inbox. A temporary email error delays retries by 5 minutes, then 15 minutes, then 60 minutes between further attempts. Existing D1 requests from before the email migration have status `legacy` and are not sent again. A send that succeeds immediately before its D1 status update fails may produce a duplicate notification; the reference in the subject identifies it.
