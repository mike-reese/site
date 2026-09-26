# Working on this repo

Read `README.md` first.

## Content

- Each project page has five sections: Problem, First principles, Approach, Skills I taught myself, Result. Design diagrams belong in Approach; a page may end with a sixth section of screenshots (for example "Command center screenshots") after Result.
- Each experiment page follows: Question, Setup, Rule set before the data, Result, (What went wrong first), Limits, Reproduce. The title states the finding.
- Each project sets `agentic` (0 = fully deterministic, 1 = fully agentic), an optional `group`, and `tags` taken from `[work] tags` in `content/profile.toml`. The home page sorts by `agentic` and filters by tag; the build rejects unknown tags.
- Experiments live in group folders: `content/experiments/<group>/` holds `group.toml` (the causal question and hypothesis) and one Markdown file per experiment. Each experiment's `condition` names the task, the codebase, the steps with their prompt style (imperative or declarative), and `z3-checked algebra` where the algebra arm carried z3 proofs. The build rejects an experiment file outside a group folder and a group folder without `group.toml`.
- Numbers in experiment results come from `data/experiments/*.json` through `{{chart}}` and `{{stage_table}}`. Do not type result numbers by hand.
- Mark anything Mike has not confirmed with `[[confirm: ...]]`. Never invent a figure, title or date.
- Keep off the site: customer names other than Attachments King, pricing, credentials, the Stripe account, Matchpoint's brand and product lists, and anything about solving the Hone hiring puzzle.

## Code

- The MCP tools are defined only in `mcp/server.json`. The Worker lists them and validates arguments against them, and the build documents them in `llms.txt`. A test fails if a listed tool has no implementation.
- `site-core` must build for both the native target and `wasm32-unknown-unknown`.
- Before committing: `cargo test`, `cargo build -p site-worker --target wasm32-unknown-unknown`, and `cargo run -p site-build -- build`.
