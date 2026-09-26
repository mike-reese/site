+++
title = "Experiment harness"
headline = "Pre-registered, isolated experiments on coding agents"
org = "Independent research"
period = "2026"
role = "Sole author"
stack = ["Python", "Docker", "SQLite", "LLM judges", "z3"]
summary = "Isolated runtime experiments on agentic techniques. Goal is pure-signal hypothesis testing, prioritizing rapid iteration and validation with toy model repos. Uses Scientific Method - causal claims, control/test arms, measurable outcomes, separate validation environment combining quantitative and qualitative measurements, multiple runs to reduce variance."
agentic = 0.6
tags = ["Containers", "Evals", "Python", "Skills"]
+++
## Problem

Agent runs are noisy, and one impressive demo proves nothing. To learn whether a technique helps, the comparison has to be fair, and the grading has to be out of the agent's reach.

## First principles

- **One causal contrast.** Arms differ in exactly one configuration slot; everything else is held fixed.
- **Nothing shared.** Arms share no network, file or process. The grader sees exactly what the agent wrote and cannot change it.
- **Rule before data.** The prediction, the falsifier and the decision rule are fixed before the first run, and the harness computes the verdict.
- **Count and judge separately.** What can be counted is counted mechanically; what needs judgment gets a judge with frozen rubrics. Neither overwrites the other.

## Approach

**Config-driven arms.** A manifest names the system and the grading environment by repository and commit, and each arm by its configuration. The harness refuses a manifest whose arms differ in more than one slot.

[![One experiment: the same seed in every arm, one configuration per arm, and arms that share no network, file or process](/static/img/harness-design-arms.jpg)](/static/img/harness-design-arms.jpg)

**Isolated, dockerized arms.** Each arm runs as its own containers in a private network namespace, each with its own filesystem. The agent writes its workspace read-write. After it stops, the grader reads the same directory through a read-only mount, so it sees exactly what was written and cannot change it. Only images that pass a conformance episode can launch.

[![One directory, two mounts: the agent's container writes the workspace, and the grader's container reads it read-only](/static/img/harness-design-mounts.jpg)](/static/img/harness-design-mounts.jpg)

**Quantitative and qualitative, side by side.** The system records its own cost (tokens, time) and, where the algebra carries proofs, how many z3 obligations hold. The grading environment runs the mechanical checks (tests, lint, lines, complexity) and, separately, a judge that scores against frozen rubrics on seven dimensions, with its full report kept. Every value is a row in a SQLite store committed to git, and a local observer draws each run.

[![E022 in the observer: the agent's build and the judge's review tracked separately per arm, with the score of each stage](/static/img/harness-e022-totals.jpg)](/static/img/harness-e022-totals.jpg)

## Skills I taught myself

- **Experiment design** for noisy, qualitative systems.
- **LLM-as-judge grading** with frozen rubrics.
- **Container isolation**: Docker network namespaces and bind mounts.
- **z3**, to check the algebraic specifications under test mechanically.

## Result

21 experiments and 27 runs so far, grouped by causal question. No positive result for algebraic specs yet, and the nulls are published: see [Experiments](/#experiments) and [E022](/experiments/e022/).

[![The observer's ledger for group G001: the configuration that differs between arms, and each experiment's scores and verdict](/static/img/harness-ledger.jpg)](/static/img/harness-ledger.jpg)

Repository: [github.com/mike-reese/telos-experiment-harness](https://github.com/mike-reese/telos-experiment-harness) [[confirm: public]]
