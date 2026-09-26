+++
title = "Loop Harness"
headline = "Generator, evaluator and judge agents working through 465 work units"
org = "Matchpoint Intelligence"
period = "2026"
role = "Sole Developer"
stack = ["Codex", "Claude Code", "Python", "SQLite", "git worktrees"]
summary = "Ideator -> Author -> Generator → Evaluator → Judge automated loops over 465 work units folded about 20 repos into monorepos. DAG dependency graph, Observability dashboard, Full telemetry coverage with 'Miner' agents triggered on merges to identify design pattern opportunities, operational complexity improvements, and removal candidates (bloat reduction). Account pool with automated swapping and session resume when limits were hit."
agentic = 1.0
group = "Software factories"
tags = ["Evals", "Python", "Hooks", "Skills"]
+++

## Problem

Our initial implementation for the compatibility matching system was coupled to a Shopify Integration. We needed to refactor and decouple it to make it provider agnostic to allow us to support other markets (like physical dealerships). I had to fold about 20 legacy repos into bounded-context monorepos while also standardizing the platform architecture: 465 work units. That was too much to do by hand, so I built a loop harness (Early 2026) and dependency graph to maximize the throughput.

## First principles

- This was a pre-scoped, well-bounded transition with multiple facets (Refactor, Monorepo transition, Architecture Standardization)
- Work with dependencies can be scheduled like a build graph and executed in independent parallel streams.

## Approach

The Matchpoint Loop Harness:

1. parses work orders into a SQLite ledger, with waves and a dependency graph;
2. picks the next eligible work order and opens a git worktree for it;
3. has a **generator** agent write the change;
4. has a fresh-session **evaluator** check it;
5. has a separate fresh-session **stop-judge** give the verdict;
6. merges development changes automatically and holds production changes for owner approval.

[![One work unit through the Loop Harness: campaign, ledger, frontier and dispatch; then a generator, preflight checks, an evaluator and a stop-judge; then a retry, an owner question, or a merge to Dev, with 465 merged](/static/img/loop-harness-work.png)](/static/img/loop-harness-work.png)

It also has pause, stop and recover controls, and a web console. Extended further with mining agents to proactively identify opportunities for design pattern reuse, operational complexity improvements, and code removal.

[![Telemetry and self-improvement: the sources of record feed collectors, a snapshot, the console and a shipper to AWS; open obligations spawn self-improvement agents, whose work orders go back into the ledger](/static/img/loop-harness-telemetry.png)](/static/img/loop-harness-telemetry.png)

[![The Loop Harness console: every wave's progress read from the ledger, total token usage, and pause, resume and stop controls](/static/img/loop-harness-console.png)](/static/img/loop-harness-console.png)

[![The console's self-improvement view: each miner's motions and last run, including 50 by the incident miner, 33 by the pattern miner and 11 by the efficiency miner](/static/img/loop-harness-miners.png)](/static/img/loop-harness-miners.png)

## Skills I taught myself

- **Multi-agent orchestration** with Codex and Claude Code.
- **Building a software factory** which also required the account pool, throughput and efficiency telemetry, and an observability / command center dashboard
- **Ledger-driven scheduling** with SQLite and independent git worktrees.

## Result

A 55.9k-line engine with 152 test files, telemetry stores, and a command center. One run applied a 105-work-order amendment at a concurrency of 6. Max token burn was 2.0B tokens in one day, rotating through 14 Claude Accounts and 3 OpenAI Accounts.
