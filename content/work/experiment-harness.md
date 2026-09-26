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

"You have enough ideas to kill this company." -- Jeff Wilke, to Jeff Bezos early on at Amazon. I have a lot of ideas. I need a process to rapidly validate whether they're worth pursuing - and the best process for that is the scientific method. The experiment harness exists to create a controlled environment where I can rapidly test ideas via pure-signal experiments. Goal is to quickly design an experiment and a scrap environment to test it in, measure the outcome against a control, and look for an outsized measurable impact before deciding to implement it in a production system.  

## First principles

- **Code generation moves at machine speed.** So why not take advantage of that? Telemetry on everything. Rapid, disposable repositories. Low-friction command center for humans to rapidly register repos and configure experiments.
- **Has to be a pure signal.** Experiment arms may only differ in exactly one configuration slot; everything else is held fixed. With experiment creation being low-friction, allows us to do lots of pure-signal runs concurrently rather than trying to test everything at once.
- **It has to represent reality as closely as possible.** It's a literal isolated, ephemeral clone of the system. Done via "Test System" and "Test Environment" pairs in Docker containers. Separate arms are isolated as well - they share no network, file or process. The grader sees exactly what the agent wrote and cannot change it. 
- **Rules are fixed at experiment design stage.** The claim, prediction, the falsifier, and the decision rule are fixed at experiment start and do not change. We test within those bounds only.
- **Quantitative and Qualitative Measurements.** What can be measured quantitatively is done so mechanically; what needs judgment gets an eval - a judge with frozen rubrics for the entire experiment set. Both are necessary for a full picture of the impact.

## Approach

**Config-driven arms.** A manifest names the system and the grading environment by repository and commit, and each arm by its configuration. The harness refuses a manifest whose arms differ in more than one slot.

[![One experiment: the same seed in every arm, one configuration per arm, and arms that share no network, file or process](/static/img/harness-arms.png)](/static/img/harness-arms.png)

**Isolated, dockerized arms.** Each arm runs as its own containers in a private network namespace, each with its own filesystem. The agent writes its workspace read-write. After it stops, the grader reads the same directory through a read-only mount, so it sees exactly what was written and cannot change it. Only images that pass a conformance episode can launch.

[![One directory, two mounts: the agent's container writes the workspace, and the grader's container reads it read-only](/static/img/harness-mounts.png)](/static/img/harness-mounts.png)

**Quantitative and qualitative, side by side.** The system records its own cost (tokens, time) and, where the algebra carries proofs, how many z3 obligations hold. The grading environment runs the mechanical checks (tests, lint, lines, complexity) and, separately, a judge that scores against frozen rubrics on seven dimensions, with its full report kept. Every value is a row in a SQLite store committed to git, and a local observer draws each run.

[![E022 in the observer: the agent's build and the judge's review tracked separately per arm, with the score of each stage](/static/img/harness-e022-totals.jpg)](/static/img/harness-e022-totals.jpg)

## Skills I taught myself

- **Experiment design** for noisy, qualitative systems.
- **LLM Evals** with weighted grading and specific categorical assignment criteria.
- **Container isolation**: Paired containers, network egress config, lifecycle management.
- **z3**, and SMT solvers, to see if the algebraic specifications idea requiring mechanical validation reduced inference.

## Result

21 experiments and 27 runs so far, grouped by causal question. No positive result for algebraic specs yet, and the nulls are published: see [Experiments](/#experiments) and [E022](/experiments/e022/).

[![The observer's ledger for group G001: the configuration that differs between arms, and each experiment's scores and verdict](/static/img/harness-ledger.jpg)](/static/img/harness-ledger.jpg)

Repository: [github.com/mike-reese/telos-experiment-harness](https://github.com/mike-reese/telos-experiment-harness) [[confirm: public]]
