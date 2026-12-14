+++
title = "Telos"
headline = "A derived-truth context layer for long-running coding agents"
org = "Independent research"
period = "2026"
role = "Sole author"
stack = ["Python", "Rust", "Dolt", "FastAPI", "Cytoscape.js", "MCP", "Claude Code hooks", "Codex hooks", "Docker"]
summary = "Built three prototypes of a derived-truth context layer for coding agents using Dolt-versioned state, MCP tools, Claude Code and Codex hooks, and isolated Docker candidate checks. Enforced tool routing lifted Telos read adoption from 0.0 to 0.71, and a trained context selector retrieved all 3 expected governing records on 48 of 48 held-out toy cases."
agentic = 0.8
order = 7
tags = ["Containers", "Rust", "Evals", "Python", "Graph data", "Frontend", "MCP", "Hooks"]
+++

## Problem

Long-running coding agents handle local edits well, but lose system-wide invariants across turns. Without direct access to current architectural decisions, rationale, and measurable objectives, four failure modes compound quickly across autonomous loops: drift, bloat, sprawl, and regressions.

## First principles

- **Separate derived truth from raw knowledge.** Repositories accumulate notes, tickets, and old docs that contradict one another. An agent needs the current derived truth state for its task, not an unbounded dump of historical text.
- **Deliver the minimal governing context per turn.** Declarative prompts break when agents miss a governing constraint or drown in irrelevant tokens. Context assembly should select the smallest subgraph of constraints that actually changes how the agent executes the task.
- **Evaluate candidate changes in isolation.** Candidate edits should execute inside ephemeral containerized copies of the codebase and pass explicit context, action, and effect checks before promotion.
- **Separate telemetry from generation.** Recording every context read, tool call, proposal check, and task outcome produces an auditable trace for diagnosing where context selection failed.

## Approach

Core runtime code and shared schemas are published at [mike-reese/telos-system-core](https://github.com/mike-reese/telos-system-core) and [mike-reese/telos-contracts](https://github.com/mike-reese/telos-contracts). The design evolved across three prototypes:

- **Prototype 1 (Python).** Built an installable package backed by five Dolt databases (knowledge graph, sessions, telemetry, work, state), Claude Code and Codex hooks, a Docker candidate controller, and a Cytoscape.js Observer UI. Each state bundle pinned a git commit alongside exact Dolt revisions so candidate runs executed on isolated branches.
- **Prototype 2 (Rust and Python).** Added an application layer that packages governing context with each submitted prompt, replaced most shell hooks with MCP tools, and ran explicit context, action, and effect checks on every proposal. Added a dependency-trace parity check that identifies and replays affected subgraph nodes whenever schemas expand.
- **Prototype 3 (Rust, experimental).** Inverted the architecture so derived truth is modeled as a first-class state object rather than a post-hoc byproduct, paired with a full-flow toy lab (Dolt state, embedding retrieval, trained context selector, token budgeting, and a local LLM). Design hypotheses are tested in the separate Docker experiment runner before promotion into reference code.

The three diagrams below show Prototype 2's ontology, seven-stage operation flow, and dependency-trace parity pass.

[![One Telos node informs and instructs: its description tells an agent what is true, its use tells the agent how to act, its owner's schema checks the result, and captured reads link each output to the use it followed](/static/img/telos-ontology.png)](/static/img/telos-ontology.png)

[![One operation runs seven stages on its own branch: Operation, Checks (Context, Action, Effect), Validate by a person, Parity Check, Promote, Merge Check and Merge; a failed Parity Check invokes Parity, which returns a corrected delta to Promote](/static/img/telos-operation.png)](/static/img/telos-operation.png)

[![Parity on the Definition example: the Parity Check finds two misses, the dependency trace runs back to the use of foundation:ontology, and the replay reruns the root operation and the Definition operation in containers on B1, returning one delta to Promote on B0](/static/img/telos-parity.png)](/static/img/telos-parity.png)

![The Telos Observer: which parts of the knowledge graph agents read, and how often](/static/img/telos-observer.jpg)

## Skills I taught myself

- **Isolated multi-variant candidate execution.** Running competing candidate patches in ephemeral Docker copies with sealed git and Dolt state bundles and objective promotion checks.
- **Agent hooks and MCP tool enforcement.** Instrumenting Claude Code and Codex via hooks and MCP servers to enforce context reads, run pre-action checks, and capture turn-level telemetry.
- **Dependency-graph parity replay.** Tracing schema and ontology changes back through recorded read lineage to replay affected operations without corrupting prior state.

## Result

- Enforcing tool access through the Telos application layer raised the share of agent reads routed through Telos from 0.0 to 0.71 on a declarative prompt setup. This measures tool adoption, not downstream task quality.
- In a 48-situation held-out toy lab (Dolt state, embedding retrieval, trained context selector, token budgeting, local LLM), the selector retrieved all three expected governing records on 48 of 48 cases. Frontier-model end-to-end outcome comparisons remain unrun, and the architecture stays experimental.
- Public repositories: [github.com/mike-reese/telos-system-core](https://github.com/mike-reese/telos-system-core) and [github.com/mike-reese/telos-contracts](https://github.com/mike-reese/telos-contracts).
