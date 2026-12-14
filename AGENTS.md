# Working on this repo

Read `README.md` first.

## Content

- Each project page has five sections: Problem, First principles, Approach, Skills I taught myself, Result. Design diagrams belong in Approach; a page may end with a sixth section of screenshots (for example "Command center screenshots") after Result.
- Experiment pages answer first, then drill down: the answer, The arms, Results, Totals, Details. Everything after the answer compares arms. The title states the finding in words; the numbers come from the data.
- Each experiment page is one condition of its group: a two- or three-sentence answer; The arms (this condition's task, a card per arm, the setup); Results (the verdict, the rule, every stage of every check, the noise); Totals (each run's score, tokens and time against the control); Details (the prediction set before the runs, z3, what went wrong first, runs, limits specific to this condition, source data).
- A group with `data` in `group.toml` has its own page, `group.md`, titled by the group's `finding`. It follows the same order: the answer; The arms (how a run works, a card per kind of arm, the hypothesis, how a stage passes); Results (the effect figure and table, the noise); Totals (tokens and time against the control); Details (the conditions, how the work was graded, the rule, limits, data and methods). No advice or next-steps sections: the site is for recruiters.
- Arms: `[forms]` in `group.toml` gives each docs form its label and what it gives the agent, from the system's own form definitions. Use one label per kind of arm in every condition. A condition page's front matter can replace a form's `given` under `[given]` where that condition's form differed. Only the arms in `hypothesis_arms` (Algebraic docs, Algebraic docs + z3) are hypothesis arms, on every page; Prose docs is always a comparison arm, even where a condition's rule checks it. Hypothesis arms get a bordered card, an accent name in tables, and a marked row where comparison arms share the table.
- Result tables group their rows under full-width headings: by condition on the group page, by part of the rule on a condition page, with each part's outcome (met or not met). Columns keep one width per kind, so tables line up. Every row that breaks runs down names its builder model where the models differ. Scores in Totals average the stages every arm of the run scored; tokens and time are the harness's run totals.
- Each project sets `order` (explicit display order on the home page, lowest first), an optional `group`, optional `agentic` metadata, and `tags` taken from `[[work.filters]]` in `content/profile.toml`. The home page sorts by `order` and filters by tag; the build rejects unknown tags.
- Self-study entries live in `content/self-study/<slug>.md` with TOML front matter (`title`, `headline`, `period`, `status`, `focus`, `stack`, `summary`, optional paired `repo_label`/`repo_url`, and `order`). Link only public practice repositories; never expose private notebook URLs or local paths, and distinguish walked-through modules from completed gates.
- Experiments live in group folders: `content/experiments/<group>/` holds `group.toml` (the causal question and hypothesis) and one Markdown file per experiment. Each experiment's `condition` names the task, the codebase, the stages with their prompt style (imperative or declarative), and `z3-checked algebra` where the algebra arm carried z3 proofs. The build rejects an experiment file outside a group folder and a group folder without `group.toml`.
- Numbers in experiment results come from `data/experiments/<group>.json` through the markers listed in `crates/site-build/src/findings.rs`. The harness writes that file (`notebooks/export_findings.py`); the site never reads the tracking store. A condition's result, `condition` and `status` come from the data, and the build rejects them in front matter. Do not type result numbers by hand.
- Report scores on the harness's own scale, 0 to 1, with the decision rule's thresholds as the manifests state them.
- Mark anything Mike has not confirmed with `[[confirm: ...]]`. Never invent a figure, title or date.
- Keep off the site: customer names other than Attachments King, pricing, credentials, the Stripe account, Matchpoint's brand and product lists, and anything about solving the Hone hiring puzzle.

## Code

- The MCP tools are defined only in `mcp/server.json`. The Worker lists them and validates arguments against them, and the build documents them in `llms.txt`. A test fails if a listed tool has no implementation.
- `site-core` must build for both the native target and `wasm32-unknown-unknown`.
- Before committing: `cargo test`, `cargo build -p site-worker --target wasm32-unknown-unknown`, and `cargo run -p site-build -- build`.
