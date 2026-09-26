+++
title = "Loop Harness"
headline = "Generator, evaluator and judge agents working through 421 work units"
org = "Matchpoint Intelligence"
period = "2026"
role = "[[confirm: role]]"
stack = ["Codex", "Claude Code", "Python", "SQLite", "git worktrees"]
summary = "Ideator -> Author -> Generator → Evaluator → Judge automated loops over 421 work units folded about 20 repos into monorepos. DAG dependency graph, Observability dashboard, Full telemetry coverage with 'Miner' agents triggered on merges to identify design pattern opportunities, operational complexity improvements, and removal candidates (bloat reduction). Account pool with automated swapping and session resume when limits were hit."
agentic = 1.0
group = "Software factories"
tags = ["Evals", "Python", "Hooks", "Skills"]
+++

## Problem

One engineer had to fold about 20 legacy repos into bounded-context monorepos: 421 work units. That was too much to do by hand, and a single agent session loses the thread long before the end.

## First principles

- Agents write code well but grade their own work poorly. A fresh session that did not write the code judges it better.
- Work with dependencies can be scheduled like a build graph.
- Production changes need a human.

## Approach

The Matchpoint Loop Harness:

1. parses work orders into a SQLite ledger, with waves and a dependency graph;
2. picks the next eligible work order and opens a git worktree for it;
3. has a **generator** agent write the change;
4. has a fresh-session **evaluator** check it;
5. has a separate fresh-session **stop-judge** give the verdict;
6. merges development changes automatically and holds production changes for owner approval.

It also has pause, stop and recover controls, and a web console.

## Skills I taught myself

- **Multi-agent orchestration** with Codex and Claude Code.
- **Ledger-driven scheduling** with SQLite and git worktrees.

## Result

A 55.9k-line engine with 152 test files. One run applied a 105-work-order amendment at a concurrency of 6. [[confirm: how many of the 421 work units finished]]
