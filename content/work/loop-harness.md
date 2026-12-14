+++
title = "Loop Harness"
headline = "Autonomous multi-agent factory that merged 465 refactoring units across ~20 repos at 1B tokens/day"
org = "Matchpoint Intelligence"
period = "2026"
role = "Sole Developer"
stack = ["Codex", "Claude Code", "Python", "SQLite", "git worktrees"]
summary = "Built an autonomous Ideator, Author, Generator, Evaluator, and Judge pipeline that merged 465 work units across ~20 repositories into bounded-context monorepos at 1B tokens/day (peaking at 2.0B/day). Cut dispatch-to-merge p90 latency from 69.91 hours to 11.67 hours with 81.1% first-pass yield and automatic multi-account quota rotation."
agentic = 1.0
order = 4
group = "Software factories"
tags = ["Evals", "Python", "Hooks", "Skills"]
+++

## Problem

Our initial compatibility matching system was tightly coupled to a single Shopify integration. Supporting other sales channels, such as physical dealerships, required decoupling the platform into provider-agnostic bounded-context monorepos and standardizing architecture across roughly 20 legacy repositories. That migration decomposed into 465 dependent work units. Doing 465 coordinated refactors by hand would have stalled the company for months, so I built a dependency-scheduled multi-agent factory in early 2026 to execute the transition safely at high throughput.

## First principles

- **Scope before autonomy.** A migration with explicit target boundaries (refactor, monorepo consolidation, and architecture standardization) can be broken into discrete verifiable work orders.
- **Schedule dependent work like a build graph.** Expressing cross-repo dependencies in a DAG lets independent branches run in parallel while blocking downstream work until prerequisites merge cleanly.
- **Separate generation from judgment.** An agent that writes code should never grade its own diff. Fresh-session evaluators and stop-judges eliminate self-confirmation bias before merge.

## Approach

For each work unit, the Loop Harness:

1. parses work orders into a SQLite ledger with waves and a dependency graph;
2. selects the next eligible frontier order and opens an isolated git worktree for it;
3. dispatches a **generator** agent to implement the change;
4. runs preflight checks and a fresh-session **evaluator** to inspect the result;
5. runs a separate fresh-session **stop-judge** to render the final verdict;
6. merges approved development work automatically while holding production changes for owner sign-off.

[![One work unit through the Loop Harness: campaign, ledger, frontier and dispatch; then a generator, preflight checks, an evaluator and a stop-judge; then a retry, an owner question, or a merge to Dev, with 465 merged](/static/img/loop-harness-work.png)](/static/img/loop-harness-work.png)

To keep long runs moving without manual babysitting, I added pause, stop, and recovery controls, a web command console, and an account pool that rotated cleanly across 14 Claude accounts and 3 OpenAI accounts with automatic session resume whenever rate limits hit. On every merge, background miner agents scanned the telemetry ledger to propose reusable design patterns, flag recurring incidents, and queue bloat-removal work orders back into the ledger.

[![Telemetry and self-improvement: the sources of record feed collectors, a snapshot, the console and a shipper to AWS; open obligations spawn self-improvement agents, whose work orders go back into the ledger](/static/img/loop-harness-telemetry.png)](/static/img/loop-harness-telemetry.png)

## Skills I taught myself

- **Multi-agent orchestration.** Coordinating Codex and Claude Code across isolated git worktrees with separated generator, evaluator, and stop-judge sessions.
- **Factory observability and quota pooling.** Building throughput waterfalls, tripwire extinction tracking, and automated multi-account rotation with session resume.
- **Ledger-driven DAG scheduling.** Driving concurrent waves, amendment campaigns, and miner-proposed work orders from a single SQLite ledger.

## Result

Merged 465 work units across roughly 20 repositories into standardized monorepos, verified by 152 test files. Dispatch-to-merge p90 dropped from 69.91 hours to 11.67 hours (median 1.92 hours) with an 81.1% first-pass yield. One campaign applied a 105-work-order amendment at concurrency 6, and sustained throughput reached 1B tokens/day (peaking at 2.0B tokens in one day across 14 Claude accounts and 3 OpenAI accounts).

## Command center screenshots

From the console's Telos view, as of 2026-08-08.

[![The Telos view's tripwires: each tripwire's hits, its true, false and unadjudicated dispositions, median time to clear, trend, and extinction status, where a tripwire that never fires is reviewed for deletion](/static/img/loop-harness-tripwires.png)](/static/img/loop-harness-tripwires.png)

[![The Telos view's throughput: median 1.92 h and p90 11.67 h from dispatch to merge, against a pre-Telos baseline of 1.93 h and 69.91 h; a phase waterfall where generation is the widest bar; 81.1% first-pass yield; frontier starvation; and amendment latency](/static/img/loop-harness-throughput.png)](/static/img/loop-harness-throughput.png)

[![The Telos view's recent wins: patterns minted by the standardization process, such as PAT-004 admission permit gate and PAT-025 evidence-command classification, alongside what-worked entries](/static/img/loop-harness-recent-wins.png)](/static/img/loop-harness-recent-wins.png)

[![The console's self-improvement view: each miner's motions and last run, including 50 by the incident miner, 33 by the pattern miner and 11 by the efficiency miner](/static/img/loop-harness-miners.png)](/static/img/loop-harness-miners.png)
