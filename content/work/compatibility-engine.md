+++
title = "Compatibility engine"
headline = "Turning \"will it fit my machine?\" into set intersection across 173 million pairs"
org = "Matchpoint Intelligence"
period = "2024 to 2026"
role = "Sole Developer"
stack = ["Python", "AWS Step Functions", "Lambda", "SQS", "DynamoDB", "Neptune", "Gremlin", "OpenCypher", "CDK", "Bedrock"]
summary = "Built a physics-based compatibility engine for heavy machinery and attachments on AWS. Modeled fit as the intersection of connect, power, and lift relations across hardware components, scaling to 25M nodes, 100M edges, and 13.99M validated fit edges across 230+ manufacturers with under 1 minute single-entity recompute."
agentic = 0.2
order = 1
tags = ["AWS", "Python", "Graph data"]
+++

## Problem

A buyer looking at a heavy-equipment attachment has one question the industry does not answer online: will it work on my machine? Heavy equipment has no fitment standard like automotive's ACES and PIES. Across 4,586 machine configurations and 37,638 product variants, there were roughly 173 million possible pairs. Most of the industry relies on tribal knowledge and phone calls. Hand-maintained fitment spreadsheets fall behind every time a model or attachment changes, and they never explain *why* a pair fits or fails. Because attachment fit is a mechanical interaction governed by physics, computing compatibility directly from component specifications solves both accuracy and explanation.

## First principles

Physical fit reduces to three mutually exclusive mechanical relationships. Each relationship depends on one specific component of a machine, not the whole machine. Separating the responsible components and standardizing their specifications turns fitment into set math:

- **Connect.** Does the machine's interface match the attachment's mount?
- **Power.** Can the machine's hydraulic flow, pressure, or PTO horsepower run the attachment's motor?
- **Lift.** Can the machine safely lift the attachment's operating weight?

Compatibility is then set intersection. Each machine group `g` requires a subset `Req(g)` of the three relations:

    Compatible(g) = ⋂ { R_f : f ∈ Req(g) },   R_f ⊆ Configurations × Variants

## Approach

I decomposed machines into components and configurations, and products into variants. Step Functions fans out the connect, power, and lift computations in parallel from canonical component facts. Every computed edge retains its physical margins (flow, pressure, lift), so every fit answer carries the exact reason behind it. Results bulk-load into Neptune Database for traversal writes and Neptune Analytics for low-latency reads.

Upstream, an LLM extracts facts with citations from manufacturer spec sheets, and deterministic validators reject any record that fails a rule check before publication. Because connect, power, and lift are independent facets and machines and attachments sit on separate sides of the graph, recomputation shards cleanly and heals automatically. Editing one machine recomputes only the affected edges for that machine, and editing one attachment recomputes only the affected edges for that attachment. On a 25M-node, 100M-edge graph, a full single-machine or single-attachment recompute finishes in under 1 minute. Applications and agents query the results over REST, Streamable HTTP MCP, and a CLI, all generated from one OpenAPI contract.

The five diagrams below show the full Dev architecture.

[![The data journey, as specified for Dev. Inlets: a document fetcher for manufacturer pages and PDF spec sheets, public-source acquisition including portal submissions, and store webhooks, catalog runs and CSV files through provider adapters. Vehicle-Graph (LLM extraction with citations, seven validation layers, operator overrides, publication by pull request) and Product-Enrichment (persistent product ids, fields with provenance and confidence, ProductSourceRecord@v1) standardize the data under shared paired schemas. Machines land in an S3 vehicle bucket and products in the ProductMetadataExtensions table. A DiffDetector and Planner schedule only the affected work, including operator direct fits. The Compatibility Engine computes power, lift and connect edges, then fit edges, and a single writer loads Neptune Database and Analytics with a receipt per load. Compatibility-View, Agent Data Access (REST, MCP, CLI) and the store projection serve the results. The loop: fit results settle back into the product table, whose stream rebuilds each product's Bloom filter, and a change analyzer ignores the write-back so it never retriggers compute.](/static/img/compat-journey.png)](/static/img/compat-journey.png)

[![Building the machine graph with set algebra. A profile per family (tractor, tractor loader arms, loader) supplies the registries every stage reads. Canonical facts become vertices and properties, and vertices are filtered into sets by label: VE vehicle, AHS hydraulics, RH rear hitch, LA loader arms, TFK kit, AI interfaces, with THI the hitch interfaces and LAI = AI ∖ THI. Optional sets add the empty element, S_z = S ∪ {∅}. Loader-arms configurations are LAC = LA × TFK_z × MSL × BASE × LAI, which is 1 × 2 × 2 × 3 × 1 = 12 for one real arms model. Tractor configurations are C = VE × AHS × RH × LAC_z × CFG, so the count is VE · AHS · RH · (LAC + 1) · CFG, where the +1 is the tractor without a loader. Each tuple becomes a Configuration vertex with edges by rule: vehicle, hydraulics and rear hitch exactly once, loader arms zero or one times, and none for ∅. Registry UUIDs keep ids stable across rebuilds.](/static/img/compat-vehicle-sets.png)](/static/img/compat-vehicle-sets.png)

[![Paired schemas: each rule pairs a machine component field with a product variant field. can_power hydraulic: the machine's flow_rate_max must fall within the variant's minimum and maximum hydraulic flow, and its system_pressure may exceed the variant's max_operating_pressure_psi by no more than 5%. can_power PTO: engine_hp within the variant's minimum and maximum tractor horsepower. can_lift: variant weight no more than the rated lift capacity, meaning the 50% rating on wheeled loaders, the 35% rating on tracked loaders, or the loader-arm or 3-point hitch capacity on tractors. can_connect: one of 22 registered interface and mount pairs, 18 direct and 4 through an adapter, joining 24 shared interface nodes to shared mount nodes. A configuration fits a variant when power passes and any required connect and lift paths exist; margins stay on the power and lift edges, and a direct fit beats an adapter fit. One version set pins the schemas, rules, pairs, registry and Bloom format together.](/static/img/compat-paired.png)](/static/img/compat-paired.png)

[![Recompute only what changed. A change to a machine component or a product variant fires an object event or table stream. The DiffDetector diffs the subgraph before and after and names the edges to drop and the facets to recompute. The Planner, in Step Functions, syncs the graph, resolves ids, builds shards and launches the engine; bulk recompute releases a tenant's variants into the same queue in 1,000-variant chunks. Requests group into cohorts of up to 120 shards, flushed every 10 seconds, with five running at once. The minor phase computes power, lift and connect edges in parallel, one shard per facet and seed, 120 at a time. The single writer loads them into Neptune Database and Analytics, checks both hold the same edges and writes a receipt, and only then does the major phase build fit edges per variant or configuration. Postflow settles fits into the product table, syncs vehicle records to the store and tells the read model the plan is complete. For example, new hydraulics on a machine recompute only that component's power edges and the fits through them.](/static/img/compat-recompute.png)](/static/img/compat-recompute.png)

[![Where the data lives. Systems of record: tenancy and access (tenants, clients, sites, users, entitlements, provider bindings), product identity (a ppid per tenant product and an rpid per reference product, each minted once), the enrichment workspace, machine registries (config_id, canonical facts, evidence, overrides) and the customer registry. Materialized: the product table with its stream, the vehicle bucket written only by publication, and each tenant's assortment. Graph: Neptune Database and Analytics holding the same edges, with ledgers for version sets, write receipts, bulk admission and direct fits. Projections: Compatibility-View, the store projection (a Bloom filter per product and vehicle records per store), the agent read model behind REST, MCP and CLI, and the analytics lake in S3 and Iceberg. Provider adapters ingest on one side and project on the other, chosen by each tenant's capability manifest with no default, and imports point one way: platforms, ecommerce, provider-core, compat-core. Each record has one owner, and everything downstream can be rebuilt from the records.](/static/img/compat-storage.png)](/static/img/compat-storage.png)

![A slice of the compatibility graph: a machine configuration links to its rear hitch, loader arm and auxiliary hydraulics; the rear hitch and loader arm each have a can_lift edge to a product variant, the rear hitch's interface connects to one of the variant's mounts, and the configuration has a COMPATIBLE edge to the variant](/static/img/compatibility-graph.png)

## Skills I taught myself

- **Graph modeling and Neptune.** Writing Gremlin and OpenCypher bulk-load pipelines to store and traverse physical compatibility relations directly.
- **AWS parallel orchestration.** Combining Step Functions, SQS, Lambda, DynamoDB, and CDK to shard independent facet computations and keep two Neptune stores consistent via write receipts.
- **Validated LLM extraction.** Running Amazon Bedrock extraction with source citations behind seven deterministic validation layers so bad spec-sheet parses never enter the graph.
- **Heavy machinery engineering specs.** Learned directly from founding Attachments King and selling equipment to operators myself.

## Result

Scaled the production compatibility graph to 25M nodes, 100M edges, and 13.99M validated fit edges across more than 230 manufacturers, with under 1 minute full single-machine or single-attachment recomputation. The repository is private; I can walk through the full architecture on a call.
