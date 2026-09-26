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

Agent runs are noisy, and a single impressive demo proves nothing. To know whether a technique helps, you need a fair comparison.

## First principles

One claim, one causal contrast, fixed inputs, isolation, a rule written before the data, and everything recorded.

## Approach

- **Manifests.** Each experiment has a card (question, hypothesis, prediction, falsifier) and a decision rule, written before any run.
- **One slot changes.** Every arm differs from the control in exactly one slot. A manifest that breaks this starts no container.
- **Isolation.** Each arm runs as a set of Docker containers in its own network namespace. The judge reads the workspace read-only, after the agent stops.
- **Checked instruments.** A system or grader image can launch only after it passes a conformance episode.
- **Everything kept.** Every measurement and judge report is a row in a SQLite store that is committed to git. A local observer page draws each run.

## Skills I taught myself

- **Experiment design** for noisy, qualitative systems.
- **LLM-as-judge grading** with frozen rubrics.
- **Container isolation** with Docker network namespaces.

## Result

21 experiments and 27 runs so far. There is no positive result for algebraic specs yet, and I publish the nulls. See [E022](/experiments/e022/).
