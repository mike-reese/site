+++
title = "Gas City on AWS"
headline = "Running ~12 autonomous agent crews as autoscaling EKS infrastructure with 3 merged upstream Go PRs"
org = "Matchpoint Intelligence"
period = "2026"
role = "Sole Developer"
stack = ["Gas City", "Kubernetes (EKS)", "Karpenter", "AWS CDK", "Beads", "Dolt"]
summary = "Hosted the Gas City multi-agent runtime natively on AWS EKS with Karpenter autoscaling, Dolt, and Beads across ~12 domain-scoped agent crews communicating over EventBridge. Diagnosed load-induced runtime failures from production logs and shipped 3 merged upstream Go PRs to gastownhall/gascity."
agentic = 1.0
order = 5
group = "Software factories"
tags = ["AWS", "Containers", "Python", "Graph data", "Skills"]
+++

## Problem

Our entire platform ran as Infrastructure as Code in AWS. To let coding agents respond directly to live orchestration failures, runtime events, and downstream regressions, the factory needed to run inside AWS right next to production infrastructure rather than on a laptop. Running multi-agent crews as always-on cloud workloads also exposed durability, scaling, and session-cleanup edge cases in the underlying runtime.

## First principles

- **Treat an agent crew like any other cloud workload.** Every crew needs process isolation, cluster scheduling, elastic autoscaling, and durable state.
- **Deploy agents alongside the infrastructure they maintain.** Placing crews inside the same AWS event fabric removes manual copy-paste between runtime failures and code fixes.
- **Scope one crew per business domain.** Each domain owns its repositories and specialized processes, communicating across domain boundaries over EventBridge whenever a downstream error requires an upstream fix.

## Approach

[Gas City](https://github.com/gastownhall/gascity) is an open-source Go SDK for multi-agent coding workflows where a mayor plans, worker agents build, a refinery merges, a witness and deacon monitor health, and work items live in Beads backed by Dolt. I rewrote the Gas City, Dolt, and Beads integrations to run natively on Kubernetes in AWS:

- deployed one EKS cluster per environment with Karpenter provisioning and terminating nodes as agent crews scaled;
- wrote AWS CDK stacks for networking, platform control, and cross-stack handoffs with least-privilege IAM roles per service account;
- automated repository sync jobs and custom agent packs for roughly 12 domain-scoped "cities", including the vehicle graph and client platform;
- wired cross-domain EventBridge routing so a failure in one domain could dispatch a work item to the owning upstream crew.

Running roughly 12 crews under real load exposed race conditions and telemetry gaps in the upstream Go runtime. I traced those failures in cluster logs and shipped 3 merged upstream Go PRs to [gastownhall/gascity](https://github.com/gastownhall/gascity), including [#2712](https://github.com/gastownhall/gascity/pull/2712) (preserving live session claims during orphan sweeps) and [#2668](https://github.com/gastownhall/gascity/pull/2668) (retaining Dolt error details in reaper escalations).

## Skills I taught myself

- **Kubernetes on AWS.** Running production EKS clusters with Karpenter node autoscaling and IAM roles for service accounts.
- **Cloud-native multi-agent runtimes.** Operating role hierarchies, Beads work queues, Dolt-backed state, and EventBridge domain routing in Kubernetes.
- **Debugging Go agent runtimes in production.** Tracing session-claim races and reaper escalations from cluster logs and landing fixes upstream.

## Result

Operated roughly 12 autonomous domain crews natively on AWS EKS with repositories, code changes, and deployments running inside AWS, and contributed 3 merged Go bug-fix PRs upstream to [gastownhall/gascity](https://github.com/gastownhall/gascity).
