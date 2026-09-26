+++
title = "Compatibility engine"
headline = "Turning “will it fit my machine?” into set intersection"
org = "Matchpoint Intelligence"
period = "2024–2026"
role = "[[confirm: role]]"
stack = ["Python", "AWS Step Functions", "Lambda", "SQS", "DynamoDB", "Neptune", "Gremlin", "OpenCypher", "CDK", "Bedrock"]
summary = "Invented a universal, physics-based compatbility engine for heavy machinery and attachments. Used inference to project machine and attachment specifications into hardware component-level subgraphs & used set theory to generate the cartesian product of viable component combinations. Modeled attachment fit for heavy equipment as the intersection of three physical property relationships between linked hardware components: connect, power and lift. 25M-node, 100M-edge graph."

agentic = 0.2
tags = ["AWS", "Python", "Graph data"]
+++

## Problem

A buyer looking at a mulcher needs one answer: will it work on my machine? Heavy equipment has no fitment standard like automotive's ACES and PIES. We had 4,586 machine configurations and 37,638 product variants: about 173 million possible pairs. Hand-kept fitment tables could not keep up, and they could not say *why* a pair fits.

## First principles

Fit is not a property of a pair. It follows from three physical questions, and each one is answered from facts about one side:

- **Connect:** does the machine's interface match the attachment's mount?
- **Power:** do the hydraulic flow and pressure meet the attachment's need?
- **Lift:** can the machine lift the attachment's weight?

So compatibility is set intersection. Each machine group g needs a subset Req(g) of the three relations, and

    Compatible(g) = ⋂ { R_f : f ∈ Req(g) },   R_f ⊆ Configurations × Variants

[[confirm: this formulation]]

## Approach

I split machines into components and configurations, and products into variants. Step Functions fan out the three relations in parallel from component facts. Every edge keeps its margins (flow, pressure, lift), so each “fits” carries its reason. Results bulk-load into Neptune and Neptune Analytics. Upstream, an LLM reads spec sheets into facts, and validator functions reject any fact that fails a check. [[confirm: the alternative you rejected, and why]]

## Skills I taught myself

- **Graph modeling and Neptune** (Gremlin, OpenCypher bulk loads). Fit is a relation, and a graph stores relations directly.
- **AWS orchestration** (Step Functions, SQS, Lambda, DynamoDB, CDK), to compute the relations in parallel.
- **LLM fact extraction with validators** (Bedrock), to turn spec sheets into facts a check can reject.
- [[confirm: hydraulics and lift basics — how you learned them]]

## Result

25M nodes, 100M edges and 13.99M validated compatibility edges. [[confirm: production figures, and status]] The code is private; I can walk through the design on a call.
