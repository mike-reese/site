+++
title = "Compatibility engine"
headline = "Turning “will it fit my machine?” into set intersection"
org = "Matchpoint Intelligence"
period = "2024–2026"
role = "Sole Developer"
stack = ["Python", "AWS Step Functions", "Lambda", "SQS", "DynamoDB", "Neptune", "Gremlin", "OpenCypher", "CDK", "Bedrock"]
summary = "Invented a universal, physics-based compatibility engine for heavy machinery and attachments. Used inference to project machine and attachment specifications into hardware component-level subgraphs & used set theory to generate the Cartesian product of viable component combinations. Modeled attachment fit for heavy equipment as the intersection of three physical property relationships between linked hardware components: connect, power and lift. 25M-node, 100M-edge graph."

agentic = 0.2
tags = ["AWS", "Python", "Graph data"]
+++

## Problem

A buyer looking at an attachment has a singularly important question that is not answered in the industry: will it work on my machine? Heavy equipment has no fitment standard like automotive's ACES and PIES. We had 4,586 machine configurations and 37,638 product variants: about 173 million possible pairs. Most of the industry just doesn't even have a catalog and is largely driven by tribal knowledge and phone calls. Hand-kept fitment tables can't keep up, and they certainly couldn't say *why* a pair fits or doesn't fit. This is also a mechanical interaction - it adheres to the laws of physics. So it stands to reason that a physics-based approach would solve this problem (and expose entirely new categories of information).

## First principles

Physical-world fitment follows the laws of physics, which can be derived to three mutually exclusive physical relationships. Further, each relationship is only relevant to a specific part of a complete product - not the entire thing. So we can extrapolate the responsible components, standardize their relevant specifications, and calculate subsets and supersets of compatibility from each:

- **Connect:** does the machine's interface match the attachment's mount?
- **Power:** can the hydraulic flow and pressure of the machine power the attachment's motor?
- **Lift:** can the machine lift the attachment's weight?

So compatibility is set intersection. Each machine group g needs a subset Req(g) of the three relations, and

    Compatible(g) = ⋂ { R_f : f ∈ Req(g) },   R_f ⊆ Configurations × Variants


## Approach

I split machines into components and configurations, and products into variants. Step Functions fan out the three relations in parallel from component facts. Every edge keeps its margins (flow, pressure, lift), so each “fits” carries its reason. Results bulk-load into Neptune and Neptune Analytics. Upstream, an LLM reads spec sheets into facts, and validator functions reject any fact that fails a check. Doing it this way allows for a self-healing architecture (changing any machine recomputes for all attachments from that machine, changing any attachment recomputes for all machines from that attachment), and allowed for sharding and high-concurrency (component-based subsets i.e. power, lift, connect are mutually exclusive, so can run in parallel. Each "side" is mutually exclusive, so machines and attachments can run in parallel). Used Neptune Analytics for reads for latency, Neptune Graph for traversal calculations with bulk loads -- database of 25M nodes and 100M edges had single-run speed of <1 minute for entire recompute of one machine or attachment. Apps and agents got the answers over REST, MCP and a CLI, all generated from one OpenAPI contract.

The five figures below show the full design, as specified for the Dev environment.

[![The data journey: document fetcher, public-source acquisition and store feeds feed Vehicle-Graph and Product-Enrichment, governed by paired schemas; they land in the vehicle bucket and the product table; a DiffDetector and Planner schedule the Compatibility Engine; a single writer loads Neptune; Compatibility-View, Agent Data Access and the store projection serve the results, and fit results settle back into the product table](/static/img/compat-journey.png)](/static/img/compat-journey.png)

[![Building the machine graph with set algebra: a profile supplies the registries; canonical facts become vertices and properties; labelled sets and optional sets (S ∪ {∅}) feed a loader-arms Cartesian product (1 × 2 × 2 × 3 × 1 = 12 configurations) and a tractor product C = VE × AHS × RH × LACz × CFG; each tuple becomes a Configuration vertex with rule-based edges and a stable identity](/static/img/compat-vehicle-sets.png)](/static/img/compat-vehicle-sets.png)

[![Paired schemas: auxiliary hydraulics, configuration horsepower, loader or hitch capacity and attachment interfaces each pair with a product variant field through can_power, can_lift and can_connect rules, which combine into a fit; one version set pins all of them](/static/img/compat-paired.png)](/static/img/compat-paired.png)

[![Recompute orchestration: a change goes through the DiffDetector to the Planner, as does bulk recompute; cohorts run a minor phase of power, lift and connect shards, the single writer loads them, a major phase builds fit edges, and postflow settles fits and updates the store and read model](/static/img/compat-recompute.png)](/static/img/compat-recompute.png)

[![Where the data lives: systems of record feed materialized stores, which feed the Neptune graph, which feeds projections; provider adapters ingest on the left and project on the right](/static/img/compat-storage.png)](/static/img/compat-storage.png)

![A slice of the compatibility graph: a machine configuration links to its rear hitch, loader arm and auxiliary hydraulics; the rear hitch and loader arm each have a can_lift edge to a product variant, the rear hitch's interface connects to one of the variant's mounts, and the configuration has a COMPATIBLE edge to the variant](/static/img/compatibility-graph.png)

## Skills I taught myself

- **Graph modeling and Neptune** (Gremlin, OpenCypher bulk loads). Fit is a relation, and a graph stores relations directly.
- **AWS orchestration** (Step Functions, SQS, Lambda, DynamoDB, CDK), to compute the relations in parallel.
- **LLM fact extraction with validators** (Bedrock), to turn spec sheets into facts a check can reject.
- Heavy Machinery Specifications learned from operating Attachments King and selling the equipment myself. 

## Result

25M nodes, 100M edges and 13.99M validated compatibility edges. The code is private; I can walk through the design on a call.
