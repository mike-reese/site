+++
title = "Gas City on AWS"
headline = "Running crews of coding agents as always-on infrastructure"
org = "Matchpoint Intelligence"
period = "2026"
role = "[[confirm: role]]"
stack = ["Gas City", "Kubernetes (EKS)", "Karpenter", "AWS CDK", "Beads", "Dolt"]
summary = "Forked and hosted the Gas City multi-agent runtime on AWS: one EKS cluster per environment, autoscaled with Karpenter, running about 12 agent crews, one per business domain. Custom agent packs and role definitions, rewrote Gas City, Dolt and Beads integrations to be kubernetes-native."
agentic = 1.0
group = "Software factories"
tags = ["AWS", "Containers", "Python", "Graph data", "Skills"]
+++

## Problem

Coding agents on one machine stop when it sleeps, share one checkout, and do not scale past a handful of sessions. [[confirm: why you moved agent crews to the cloud]]

## First principles

- An agent crew is a workload like any other. It needs isolation, scheduling, autoscaling and durable state.
- Work should sit in a queue the agents pull from, not in a person's terminal.
- Each business domain gets its own crew and repositories, so crews do not compete for the same code. [[confirm: this reasoning]]

## Approach

[Gas City](https://github.com/gastownhall/gascity) is an open-source SDK for multi-agent coding workflows. A mayor plans, worker agents build, a refinery merges, a witness and a deacon watch health, and work items live in Beads. I built the AWS side:

- one EKS cluster per environment, with Karpenter adding and removing nodes as crews scale;
- CDK stacks for the network, the platform and the hand-off between them, with an IAM role per service account;
- jobs that keep each crew's repositories in sync;
- about 12 “cities”, each bound to one business domain, such as the vehicle graph and the client platform.

Running it under load exposed bugs in the runtime itself, which I fixed upstream: for example [#2712](https://github.com/gastownhall/gascity/pull/2712) keeps live session claims during the orphan sweep, and [#2668](https://github.com/gastownhall/gascity/pull/2668) keeps Dolt error details in reaper escalations.

## Skills I taught myself

- **Kubernetes on AWS** (EKS, Karpenter, IAM roles for service accounts).
- **Multi-agent runtimes**: roles, work queues and session lifecycles.
- **Debugging agent systems from their logs**, then fixing the runtime upstream.

## Result

About 12 domain crews running on EKS, and fixes merged into Gas City. [[confirm: what the crews produced — work units or PRs]]
