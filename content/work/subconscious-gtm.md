+++
title = "Subconscious GTM Business Unit"
headline = "Building a Theory of Constraints GTM business unit and custom Rust + Three.js CRM from zero"
org = "Subconscious"
period = "2026–present"
role = "Technical Partnerships & Growth"
stack = ["Rust", "SQLite (WAL)", "HTML", "TypeScript", "Three.js", "Preact", "Kev-4B (llama.cpp)", "TLA+"]
summary = "Active project at Subconscious.dev. I am building the GTM business unit from zero independently on $0 budget. I migrated off an untracked Notion CRM to a custom Rust, SQLite, HTML, and Three.js CRM stack with six connector families, full row-level activity and stage-duration tracking, and an automated Weekly Business Review for leadership. Next, I am expanding it into a unified GTM Command Center running on a Theory of Constraints operating process targeting $1M ARR."
agentic = 0.7
tags = ["Rust", "Frontend", "Skills"]
+++

![Subconscious](/static/img/subconscious-logo.png)

## Problem

When I joined [Subconscious](https://subconscious.dev) in Technical Partnerships & Growth, GTM lived in a Notion table with no automated activity tracking, stale manually updated records, and no stage-by-stage visibility. Leadership had no clean way to inspect pipeline health, outbound pace, or where qualified buyers stalled without pulling founders out of engineering and product work. I set out to build the GTM business unit from zero, independently, and on $0 software budget.

## First principles

- **Treat GTM as a Theory of Constraints manufacturing line.** A pipeline produces paid customers only as fast as its narrowest stage. Pushing more volume upstream of an active bottleneck creates wasted Work in Progress (the Utilization Trap), not revenue. Every week, we measure every stage, isolate one constraint, widen that single stage, and re-measure when the bottleneck moves.
- **Capture facts at row level, never pre-summed counts.** Every email, DM, calendar event, call, and stage transition lands as its own row with full content and timestamps. Every KPI, stage-duration metric, and Weekly Business Review table rebuilds mechanically from raw rows so nothing depends on manual spreadsheet entry.
- **Own the system of record.** Off-the-shelf CRMs split message bodies, analytics, and automation across paid seats before the operating process is even proven. A single-writer Rust service on SQLite WAL runs on $0 budget, holds the complete record, and gives both people and agents one typed contract.
- **Full transparency frees leadership time.** Weekly Business Reviews generated directly from append-only CRM logs, paired with direct read access to inspect any account timeline, eliminate status meetings and let leadership stay focused on product and engineering until late-stage contract negotiation.
- **Scale throughput, not complexity.** Keep the canonical pipeline stages fixed and add agent automation only when an agent matches or beats human reply and conversion parity.

## Approach

### Custom CRM stack (shipped)

I migrated the team off Notion onto `subconscious-gtm`, a custom Rust service backed by SQLite in WAL mode with append-only history triggers and a separate rebuildable SQLite analytics marts database.

All ingestion runs through one explicit seven-stage state machine (Arrive, Resolve, Enrich, Decide, Propagate, Review, Push) on one router, one runner, and one writer, formally verified with TLA+ (`everystate`). A local open-weight decision model (Kev-4B served over `llama.cpp` on loopback) classifies account stage from thread context without sending CRM text to external APIs. The interface layers HTML, TypeScript, and Preact panels over a Three.js WebGL 3D funnel canvas with a historical time scrubber, review queue, undo history, and agent stop controls.

### Full connector suite (shipped)

Every channel plugs into the same typed `SourceAdapter` contract so adding a channel adds a thin parser, not a parallel pipeline:

- **Notion:** bidirectional pull and approval-gated write-back with stored-base conflict detection, bulk-change holds, and schema drift checks.
- **Gmail:** read-only OAuth capture with thread reconstruction, separated from an approval-gated outbound send grant.
- **Google Calendar and Meet:** read-only event, attendee, and transcript capture with customer-only filtering so internal team calls do not inflate external call metrics.
- **LinkedIn:** archive connector capturing direct messages, outbound invitations, accepted connections, posts, comments, and reactions.
- **X:** archive connector capturing posts and direct messages.
- **Structured drops and outbound logging:** JSONL drop imports, manual review entries, and logged outbound sends.

### Row-level activity tracking, stage duration, and the WBR (shipped)

Every inbound and outbound touch lands in an append-only activity log with direction, channel, thread, participants, and full message content. Database triggers record every account status change in `account_status_history`, and a Rust refresh job rebuilds SQLite marts on demand:

- **Stage duration (`mart_status_stay`):** exact entry time, exit time, and days spent in each stage for every live account.
- **Weekly funnel snapshots (`mart_funnel`):** historical stage and disposition counts rebuilt from status history.
- **Conversion and movement (`mart_conversion`, `mart_status_move`):** stage pass-through and forward or backward transitions.
- **Response latency (`mart_response`):** reply rate and median hours to first reply by channel.
- **Outbound reach and touch cadence (`mart_reach`, `mart_touch`, `mart_touches`):** account-level reach and touch volume per owner.
- **SLA stall detection (`mart_stalled`):** open engaged accounts with no touch for two business days (48-hour SLA queue).

Those marts feed an unedited Friday Weekly Business Review (WBR). Because every metric rebuilds straight from raw logs with four data-integrity guardrails (raw logs only, customer-only meeting filters, automatic rebuilds, and direct leadership read access), leadership gets complete transparency into the business unit without spending time managing it.

[![Theory of Constraints applied to GTM: total throughput equals the narrowest stage, and widening that stage lifts total pipeline output until a new stage becomes the constraint](/static/img/subconscious-gtm-toc.png)](/static/img/subconscious-gtm-toc.png)

[![Full linear throughput flow from market entry through Pre-CRM content and website capture across the Identity Wall into the canonical CRM stages and paid revenue expansion](/static/img/subconscious-gtm-throughput.png)](/static/img/subconscious-gtm-throughput.png)

[![Automated Weekly Business Review telemetry: auto-capture connectors feed an append-only activity log and auto-rebuilt summary tables, backed by four data-integrity guardrails and direct leadership audit access](/static/img/subconscious-gtm-wbr-telemetry.png)](/static/img/subconscious-gtm-wbr-telemetry.png)

### Planned GTM engineering roadmap ($1M ARR target)

The next phase expands the custom CRM into a hosted, single-window **GTM Command Center** uniting four workspaces (Operations, Marketing, CRM, and Analytics) behind one typed HTTP JSON API for both teammates and agents:

1. **Hosted multi-user Command Center and phone:** Google Workspace SSO, multi-rep sync, and an embedded Twilio WebRTC softphone with automated call transcripts unified alongside Google Meet.
2. **Pre-CRM web analytics and offer capture:** Google Analytics 4 across the Identity Wall and web-to-CRM form capture routing qualified inbound buyers directly into the pipeline.
3. **Content engine and media bank:** Cloudflare R2 storage for 1:1 sales cards, proof assets, and a closed buyer objection loop that turns recurring call objections into weekly technical content.
4. **Enrichment, unit economics, and parity-gated scale:** integrated lead enrichment, billing and GPU COGS joins tracking `LTGP:CAC > 3:1` across a four-dimension breakdown (segment, company size, use case, and channel), and agent workflows gated strictly on matching human output parity.

The business unit is executing this Theory of Constraints operating process and custom stack toward a target of **$1M ARR for Subconscious.dev**.

## Skills I taught myself

- **Theory of Constraints operating systems** applied to B2B GTM pipelines, Work in Progress limits, and Weekly Business Review governance.
- **Formal state-machine verification with TLA+** (`everystate`) bound directly to a production Rust ingestion pipeline.
- **Three.js WebGL visualization** paired with a typed TypeScript and Preact interface over live server-sent events.
- **Row-level SQLite analytics marts** covering WAL performance tuning, trigger-driven history, stage-stay duration queries, and business-day SLA math.
- **Local LLM serving** with `llama.cpp` and SHA-256 pinned weights for private CRM classification.

## Result

I built the Subconscious GTM business unit from zero independently on $0 budget. I replaced an untracked, stale Notion CRM with a live Rust, SQLite, HTML, and Three.js CRM stack running six connector families, full row-level activity and stage-duration tracking, and an automated Friday WBR that gives leadership direct visibility into pipeline health without pulling them out of product and engineering. The build is active now, expanding into the hosted GTM Command Center and executing the Theory of Constraints operating process toward $1M ARR for Subconscious.dev.

## Planned command center and operating slides

Sample architecture slides from the Subconscious GTM operating presentation (conceptual models only, no live CRM figures).

[![Full-funnel analytics model joining content, landing pages, CRM stages, and customer retention into CAC and LTGP:CAC > 3:1 across a four-dimension breakdown](/static/img/subconscious-gtm-analytics.png)](/static/img/subconscious-gtm-analytics.png)

[![Planned GTM Command Center end-state infrastructure: external connectors feed a hosted four-workspace Rust single-writer app with SQLite WAL, Cloudflare R2 media storage, automated backups, and one typed API for agents](/static/img/subconscious-gtm-infra.png)](/static/img/subconscious-gtm-infra.png)
