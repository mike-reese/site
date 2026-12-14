+++
title = "Experiment harness"
headline = "Pre-registered, isolated Docker experiments on coding agents with published null results"
org = "Independent research"
period = "2026"
role = "Sole author"
stack = ["Python", "Docker", "SQLite", "LLM judges", "z3"]
summary = "Built a pre-registered, container-isolated evaluation runner to test single-variable hypotheses on coding agents using mechanical checks, frozen LLM-judge rubrics, and Z3 proofs. Ran 21 experiments and 27 runs across 6 conditions and published honest null results whenever algebraic specs missed the preset quality margin."
agentic = 0.6
order = 6
tags = ["Containers", "Evals", "Python", "Skills"]
+++

## Problem

Early at Amazon, Jeff Wilke told Jeff Bezos, "You have enough ideas to kill this company." Engineering with coding agents creates the same trap: it is easy to dream up twenty context or prompting techniques and ship them on gut feel. I needed a fast way to test whether an idea actually improves code quality over a control before wiring it into production systems. That requires isolated single-variable experiments, frozen decision rules, and honest reporting when a hypothesis fails.

## First principles

- **Use machine-speed code generation to run disposable controlled tests.** Spin up clean scratch repositories, record full telemetry, and evaluate candidates rapidly instead of guessing on production code.
- **Enforce pure single-variable signal.** Experiment arms may differ in exactly one configuration slot while everything else stays fixed. Manifests that change two variables at once are rejected before launch.
- **Isolate the builder from the grader.** Each arm runs in its own Docker containers with private network namespaces and separate filesystems. The agent container writes the workspace read-write; after it exits, the grader container mounts the exact same directory read-only so it cannot mutate what it grades.
- **Freeze claims and decision rules before running.** The hypothesis, prediction, falsifier, and pass threshold are locked in the manifest before the first run starts.
- **Combine mechanical metrics with frozen qualitative rubrics.** Measure tests, lint, complexity, token cost, and Z3 proof obligations mechanically, then score architecture and readability with a judge locked to a fixed rubric across the entire experiment group.

## Approach

The runner lives in [mike-reese/telos-experiment-harness](https://github.com/mike-reese/telos-experiment-harness) and shares its versioned manifest and grading schemas with [mike-reese/telos-contracts](https://github.com/mike-reese/telos-contracts).

**Config-driven single-slot arms.** A manifest pins the test system and grading environment by repository and commit, and defines each arm by one configuration slot. The runner refuses any manifest whose arms differ in more than one slot.

[![One experiment: the same seed in every arm, one configuration per arm, and arms that share no network, file or process](/static/img/harness-arms.png)](/static/img/harness-arms.png)

**Isolated, dockerized arms.** Every arm executes in paired containers with no shared network, filesystem, or process space. Only container images that pass a conformance episode are permitted to launch.

[![One directory, two mounts: the agent's container writes the workspace, and the grader's container reads it read-only](/static/img/harness-mounts.png)](/static/img/harness-mounts.png)

**Mechanical and rubric grading side by side.** Each run records build tokens, wall time, and Z3 obligation pass counts alongside mechanical checks (tests, lint, complexity) and a frozen seven-dimension LLM judge whose full report is retained. Every measurement lands in a version-controlled SQLite ledger, and a local observer renders per-stage deltas across arms.

[![E022 in the observer: the agent's build and the judge's review tracked separately per arm, with the score of each stage](/static/img/harness-e022-totals.jpg)](/static/img/harness-e022-totals.jpg)

## Skills I taught myself

- **Pre-registered experiment design.** Isolating single-variable causal effects inside noisy stochastic LLM runs.
- **Structured LLM evaluation.** Writing weighted, categorical judge rubrics and locking them across multi-condition groups to prevent goalpost drift.
- **Container isolation.** Orchestrating paired agent and read-only grader containers, egress rules, and conformance checks.
- **SMT solving with Z3.** Testing whether mechanically checked algebraic specifications reduce downstream agent errors.

## Result

Executed 21 pre-registered experiments and 27 runs across 6 conditions grouped by causal question. Algebraic specifications did not beat the preset quality margin over prose controls, and all null results are published openly under [Experiments](/#experiments) and [E022](/experiments/e022-e023/). Source code is public at [github.com/mike-reese/telos-experiment-harness](https://github.com/mike-reese/telos-experiment-harness) and [github.com/mike-reese/telos-contracts](https://github.com/mike-reese/telos-contracts).

[![The observer's ledger for group G001: the configuration that differs between arms, and each experiment's scores and verdict](/static/img/harness-ledger.jpg)](/static/img/harness-ledger.jpg)
