+++
title = "Telos"
headline = "A context and control layer for coding agents, in three prototypes"
org = "Independent research"
period = "2026"
role = "Sole author"
stack = ["Python", "Rust", "Dolt", "FastAPI", "Cytoscape.js", "MCP", "Claude Code hooks", "Codex hooks", "Docker"]
summary = "Current Focus. An application layer and context management system for agentic work to facilitate delcarative, long-running tasks in an evolving system (which is every system). Purpose is to reduce Drift / Bloat / Sprawl / Regressions over long-running tasks by creating a measure for epistemic understanding with agents. Stateful Knowledgebase to derive the current 'Truth', Self-extending ontology, context / action / effect checks, telemetry on measurable system objectives and agent sessions / turns / tool use for a given declarative prompt. Three prototypes to-date. Experimentat harness exists to solely faciliate design decisions for this idea."
agentic = 0.8
tags = ["Containers", "Rust", "Evals", "Python", "Graph data", "Frontend", "MCP", "Hooks"]
+++

## Problem

Coding agents do local tasks well but lose track of why the larger system exists. Over long runs they drift, sprawl and regress.

## First principles

- An agent needs the smallest slice of the system's truth that could change its next decision, not all of it.
- A candidate change should run in an isolated copy of the whole system and be measured against declared objectives before it is kept. That works like a chess engine: propose moves, prune them with checks, keep the best measured one.

## Approach

- **Prototype 1** (about 66k lines): an installable package with five Dolt databases (knowledge graph, sessions, telemetry, work, state), Claude Code and Codex hooks, a Docker candidate controller, and a live Observer dashboard. A “state bundle” seals one git commit together with exact Dolt revisions, and each candidate runs on its own branch.
- **Prototype 2** (Rust and Python): MCP tools replace most hooks, and context, action and effect checks run on every proposal. Each substrate gets an algebraic charter, for example State = K × D.
- **Prototype 3**: a fresh Rust build in which no code starts until its contract is accepted.

![The Telos Observer: which parts of the knowledge graph agents read, and how often](/static/img/telos-observer.jpg)

## Skills I taught myself

- **Versioned databases** with Dolt (branch, merge, diff).
- **Agent hooks and MCP tools** for Claude Code and Codex.
- **Rust**, and algebraic specifications.

## Result

Once the prompt hook offered agents a way to read Telos, the share of their reads that used it rose from 0.0 to 0.71. At scale, prototype 1 hit hard limits: 609 databases, 12.9 GB of Dolt memory, and hooks running past the 30-second limit. That is why prototype 2 moved from hooks to explicit tools. [[confirm: OK to publish these numbers]]
