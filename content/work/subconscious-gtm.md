+++
title = "Subconscious GTM Business Unit"
headline = "Zero to a custom Rust + Three.js CRM, Theory of Constraints GTM engine, and live outreach in under three weeks"
org = "Subconscious"
period = "2026–present"
role = "Technical Partnerships & Growth"
stack = ["Rust", "SQLite (WAL)", "HTML", "TypeScript", "Three.js", "Preact", "Kev-4B (llama.cpp)", "TLA+"]
summary = "Active project at Subconscious.dev. Built the GTM business unit from zero independently on $0 budget while running ~168 solo outbound touches/week. Went from idea to working Rust + Three.js CRM in 48 hours and shipped 63.8k lines of Rust, 25 TLA+ models, 0.005 ms p95 SQLite lookups, six connectors, automated Friday WBR reporting, a 50-provider market audit, and a 47-revision operating plan targeting $1M ARR."
agentic = 0.7
tags = ["Rust", "Frontend", "Skills"]
+++

![Subconscious](/static/img/subconscious-logo.png)

## Problem

When I joined [Subconscious](https://subconscious.dev) in Technical Partnerships & Growth, GTM lived in a Notion table with no activity tracking, stale manually updated records, and no stage-by-stage visibility. Leadership could not inspect pipeline health, outbound pace, or mid-funnel drop-offs without pulling founders out of product and engineering.

Building a GTM business unit from zero on $0 software budget requires executing across four tracks at once: shipping production infrastructure, doing live daily outreach, researching the market, and standing up auditable weekly governance for leadership. I built and ran all four simultaneously.

## First principles

- **Treat GTM as a Theory of Constraints manufacturing line.** A pipeline generates paid customers only as fast as its narrowest stage. Pushing more volume upstream of an active bottleneck creates wasted Work in Progress (the Utilization Trap), not revenue. Every week, we measure every stage, isolate one bottleneck, widen that stage, and re-measure when the constraint moves.
- **Capture facts at row level, never pre-summed counts.** Every email, DM, calendar event, call, and status change lands as its own row with full content and timestamps. Every KPI, stage-duration metric, and Weekly Business Review table rebuilds mechanically from raw rows.
- **Build for speed in both software and execution.** Fast local reads (sub-millisecond SQLite WAL) keep both people and agents in tight loops, and short build cycles prevent strategy from outrunning live data.
- **Full transparency frees leadership time.** Weekly Business Reviews rebuilt straight from append-only CRM logs, paired with direct read access to drill into any account timeline, eliminate status meetings so leadership stays on product and engineering until late-stage negotiation.
- **Scale throughput, not complexity.** Keep the canonical pipeline stages fixed and add agent automation only when an agent matches or beats human reply and conversion parity.

## Approach

### Execution velocity, outreach while building, and CRM latency

From Day 1 at Subconscious (November 10, 2026), I ran live outbound outreach alongside the engineering build and GTM strategy instead of waiting for finished tools:

| Track | Measured output | Timeframe |
|---|---|---|
| Initial CRM + Three.js UI (`v0.01`) | Backend, Notion stored-base sync, Axum HTTP + SSE server, TS codegen, 3D WebGL funnel (204 commits) | 48 hours (Nov 11 to 12) |
| Production CRM stack | 2,825 commits, 63.8k lines of Rust, 10.1k lines of TS/CSS, 70 SQL migrations, 25 TLA+ models, 97 formal binding tests, 6 connectors | 12 active build days (Nov 11 to 24) |
| Live outbound while building | ~168 solo outbound touches/week across email, LinkedIn, and X (84% of 200/wk solo target) | Continuous during build |
| Market audit & operating system | 50-provider offer/friction audit, Operating Playbook, Infra Build Spec, 26-project Ops Plan | 10 days (Nov 18 to 28) |
| Operating deck & live WBR deck | 53-slide deck across 47 saved revisions (13-gate automated terminology linter) + 8-slide WBR deck across 8 revisions | 4 days (Nov 24 to 28) |

To choose the database architecture on facts instead of guesses, I benchmarked SQLite WAL against PostgreSQL 18 on 1,000,000 synthetic activities with real 2 KB bodies, durable commits, and ext4 NVMe storage (measured p95 latency, ms):

| Operation | Budget | SQLite WAL | PostgreSQL 18 |
|---|---:|---:|---:|
| Account lookup by ID | 1.0 ms | 0.005 ms | 0.20 ms |
| One full activity body read | 1.0 ms | 0.004 ms | 0.19 ms |
| Email to contact and account | 1.0 ms | 0.008 ms | 0.14 ms |
| Latest 50 touches with derived status-at-the-time | 5.0 ms | 0.15 ms | 0.45 ms |
| Status update plus append-only history row | 5.0 ms | 0.43 ms | 0.44 ms |
| Batch insert of 1,000 activities in one transaction | 100.0 ms | 14.3 ms | 57.4 ms |

Moving the database to ext4 NVMe cut durable WAL commits from 6.4 ms on btrfs to 0.12 ms.

### Custom CRM stack and connector suite (shipped)

I migrated the team off Notion onto `subconscious-gtm`, a single-writer Rust service on SQLite WAL with append-only history triggers and a separate rebuildable SQLite marts database.

All ingestion runs through one seven-stage state machine (Arrive, Resolve, Enrich, Decide, Propagate, Review, Push) on one router, one runner, and one writer, formally verified with 25 TLA+ models (`everystate`) and 97 Rust binding tests. A local open-weight decision model (Kev-4B on `llama.cpp`, loopback only) classifies account state without sending CRM text to external APIs. The frontend layers HTML, TypeScript, and Preact panels over a Three.js WebGL 3D funnel with a historical time scrubber, review queue, undo history, and agent stop controls.

Every channel implements one typed `SourceAdapter` contract so adding a channel adds a parser, not a parallel pipeline:

- **Notion.** Bidirectional pull and approval-gated write-back with stored-base conflict detection, bulk-change holds, and schema drift checks.
- **Gmail.** Read-only OAuth capture with thread reconstruction, separated from an approval-gated outbound send grant.
- **Google Calendar and Meet.** Event, attendee, and transcript capture with customer-only filtering so internal team calls do not inflate external call counts.
- **LinkedIn.** Archive connector capturing direct messages, outbound invitations, accepted connections, posts, comments, and reactions.
- **X.** Archive connector capturing posts and direct messages.
- **Structured drops and outbound logging.** JSONL drops, manual review entries, and logged outbound sends.

### Activity tracking, stage duration, and automated WBR (shipped)

Every touch lands in an append-only activity log with direction, channel, thread, participants, and full content. Database triggers write every status transition to `account_status_history`, and a Rust refresh job rebuilds the analytics marts on demand:

- **Stage duration (`mart_status_stay`).** Exact entry time, exit time, and days spent in each stage per live account.
- **Weekly funnel snapshots (`mart_funnel`).** Historical stage and disposition counts rebuilt from status history.
- **Conversion and movement (`mart_conversion`, `mart_status_move`).** Stage pass-through and forward or backward moves.
- **Response latency (`mart_response`).** Reply rate and median hours to first reply by channel.
- **Outbound reach and touch cadence (`mart_reach`, `mart_touch`, `mart_touches`).** Account reach and weekly touches per owner.
- **SLA stall detection (`mart_stalled`).** Open engaged accounts idle for two business days (48-hour SLA queue).

Those marts feed an unedited Friday Weekly Business Review (WBR) backed by four integrity guardrails (raw logs only, customer-only meeting filters, automatic rebuilds, and direct leadership read access). Leadership gets complete visibility into GTM without managing daily operations.

[![Theory of Constraints applied to GTM: total throughput equals the narrowest stage, and widening that stage lifts total pipeline output until a new stage becomes the constraint](/static/img/subconscious-gtm-toc.png)](/static/img/subconscious-gtm-toc.png)

[![Full linear throughput flow from market entry through Pre-CRM content and website capture across the Identity Wall into the canonical CRM stages and paid revenue expansion](/static/img/subconscious-gtm-throughput.png)](/static/img/subconscious-gtm-throughput.png)

[![Automated Weekly Business Review telemetry: auto-capture connectors feed an append-only activity log and auto-rebuilt summary tables, backed by four data-integrity guardrails and direct leadership audit access](/static/img/subconscious-gtm-wbr-telemetry.png)](/static/img/subconscious-gtm-wbr-telemetry.png)

### Outreach ramp and GTM Command Center roadmap ($1M ARR target)

Starting from ~168 solo outbound touches/week across email, LinkedIn, and X during the initial build, the operating plan ramps to **200 touches/week per person** (**400 touches/week** team capacity at 3 min/touch) and **40 live discovery calls/week** (at 30 min/call) across a two-person unit, while expanding the CRM into a hosted, single-window **GTM Command Center** uniting four workspaces (Operations, Marketing, CRM, and Analytics) behind one typed HTTP JSON API:

1. **Hosted multi-user Command Center and phone.** Google Workspace SSO, multi-rep sync, and an embedded Twilio WebRTC softphone with automated transcripts unified alongside Google Meet.
2. **Pre-CRM web analytics and offer capture.** Google Analytics 4 across the Identity Wall and web-to-CRM form capture routing qualified inbound buyers directly into the pipeline.
3. **Content engine and media bank.** Cloudflare R2 storage for 1:1 sales cards, proof assets, weekly technical webinars, and a closed buyer objection loop turning recurring call objections into weekly content.
4. **Enrichment, unit economics, and parity-gated scale.** Integrated lead enrichment, billing and GPU COGS joins tracking `LTGP:CAC > 3:1` across a four-dimension breakdown (segment, company size, use case, and channel), and agent workflows gated strictly on matching human output parity.

The business unit executes this Theory of Constraints operating process and custom stack toward **$1M ARR for Subconscious.dev**.

## Skills I taught myself

- **Theory of Constraints operating systems** applied to B2B GTM pipelines, capacity math, Work in Progress limits, and WBR governance.
- **Formal state-machine verification with TLA+** (`everystate`) bound directly to a production Rust ingestion pipeline (25 models, 97 formal binding tests).
- **Three.js WebGL visualization** layered under a typed TypeScript and Preact interface over live server-sent events.
- **Sub-millisecond SQLite engineering** covering WAL tuning, NVMe fsync benchmarking, trigger-driven history, stage-stay duration marts, and business-day SLA math.
- **Local LLM serving** with `llama.cpp` and SHA-256 pinned weights for private CRM classification.

## Result

In under three weeks from joining Subconscious on $0 budget, I built a GTM business unit from zero while running ~168 solo outbound touches/week. I went from idea to a live v0.01 Rust + Three.js CRM in 48 hours, scaled it to 63.8k lines of Rust with 0.005 ms p95 lookups, 25 TLA+ models, six connector families, full stage-duration and SLA marts, and automated Friday WBR reporting for leadership, audited 50 competing providers, and iterated a 53-slide operating plan across 47 revisions. The build is active now, ramping outbound to 400 touches/week and 40 discovery calls/week and expanding into the hosted GTM Command Center toward $1M ARR for Subconscious.dev.

## Planned command center and operating slides

Sample architecture slides from the Subconscious GTM operating presentation (conceptual models only, no live CRM figures).

[![Full-funnel analytics model joining content, landing pages, CRM stages, and customer retention into CAC and LTGP:CAC > 3:1 across a four-dimension breakdown](/static/img/subconscious-gtm-analytics.png)](/static/img/subconscious-gtm-analytics.png)

[![Planned GTM Command Center end-state infrastructure: external connectors feed a hosted four-workspace Rust single-writer app with SQLite WAL, Cloudflare R2 media storage, automated backups, and one typed API for agents](/static/img/subconscious-gtm-infra.png)](/static/img/subconscious-gtm-infra.png)
