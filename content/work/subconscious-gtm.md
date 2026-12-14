+++
title = "Subconscious GTM Business Unit"
headline = "Growing weekly outbound from 179 manual touches to 484 touches in 3.65 human hours on a $0 SaaS budget"
org = "Subconscious"
period = "Nov 2026 to Dec 2026"
role = "GTM Engineer"
stack = ["Rust", "SQLite (WAL)", "TypeScript", "Preact", "Three.js", "SVG", "Kev-4B (llama.cpp)", "TLA+ (everystate)", "OAuth 2.0 PKCE"]
summary = "Designed, built, and ran Subconscious's entire GTM business unit from zero with $0 in commercial SaaS on one Gmail mailbox. Scaled solo outreach from 179 manual touches in week 1 to 484 card touches in 3.65 human hours in week 5 (beating the 400/week two-person plan solo) and grew content from 7 to 23 posts/week on a formally verified Rust and SQLite WAL stack."
agentic = 0.7
order = 8
tags = ["Rust", "Frontend", "Skills"]
+++

![Subconscious](/static/img/subconscious-logo.png)

## Problem

Subconscious needed a working outbound, signals, content, and weekly reporting operation from scratch with one engineer, one Gmail mailbox, and $0 for commercial SaaS. There was no HubSpot, Salesforce, Clay, Apollo, or paid sequencing tool. In a company with software budget, commercial CRM, enrichment, and warehouse tools are the right default. Under a strict zero-vendor constraint, the job was to run live daily outreach from day one while growing weekly volume, shrinking human operating time, and preventing duplicate sends, silent drops, or drifted spreadsheets.

## First principles

- **One typed ingestion contract.** Every external channel (Gmail, Notion, Calendar, Meet, OBS call recordings, Slack Connect, LinkedIn, X, and GitHub) maps onto one `SourceAdapter` trait and a 7-stage state machine (`Arrive`, `Resolve`, `Enrich`, `Decide`, `Propagate`, `Review`, `Push`) so deduplication, identity resolution, retries, and ownership follow one path.
- **Verify state transitions before trusting automation.** Outbound sends, campaign enrollment, follow-up turns, and publish locks are modeled in TLA+ (`everystate`) and bound to Rust property tests so crash recovery cannot double-send an email or drop a follow-up.
- **Bind live agent work to SQL tasks.** Coding and operations agents should not float outside the work ledger. Binding each active session to an explicit SQL task (`cg task context` and Rex window/block lifecycle) ties real activity telemetry back to the task that produced it.
- **Single-writer local SQLite with Medallion layering.** Raw events land in append-only Bronze tables, normalize into Silver entities, and aggregate into Gold metrics and Weekly Business Review (WBR) marts with explicit per-metric go-live boundaries so missing external telemetry is never reported as zero.
- **Detached, idempotent delivery.** Email sends and content publishing run out of process behind file locks, staggered pacing, seed placement probes, and bounce kill switches so UI work never blocks or races delivery.

## Approach

### Live agent-to-task telemetry and formally verified CRM

I shipped v0.01 of the Rust and Three.js CRM in 48 hours to replace a manual Notion table, then built out the Preact and TypeScript Command Center backed by SQLite WAL, 68 TLA+ formal models, 518 binding tests, and 2,267 Rust tests.

To coordinate parallel agent operations without losing track of work, I tied live working agent sessions directly to SQL tasks through `cg task context` and the Rex terminal window and block lifecycle. Each session carries its bound task across worktrees, commits, and tool hooks, recording real activity telemetry back to the SQL task ledger while autonomous Codex and Claude recovery brokers clear stalled sessions and CI incidents across parallel worktrees.

Benchmarking SQLite WAL against Postgres 18 on 1 million synthetic activities measured 0.005 ms p95 lookups and 0.12 ms durable NVMe commits, removing any need for a hosted database server for a single-operator unit. Replacing sequential calls with the Gmail Batch API cut warm sync from 142 seconds to 0.42 seconds (339x faster), and delta-cursor Notion sync ran over 100x faster inside the 3 req/s rate limit.

### Medallion OLAP analytics, local LLM classification, and WBR export

A 158-metric Medallion pipeline (126 live, 32 gated pending external web and billing telemetry) drives operational dashboards, 56 coded Voice of the Customer observations, and a pure-Rust SVG and PDF exporter that renders the weekly 70-chart WBR deck directly from append-only logs.

For high-frequency triage (account status, two-gate qualification, call type, closed-lost reason, and Slack relevance), I deployed a local 4B model (`Kev-4B` on `llama.cpp`) certified against a leakage-safe evaluation suite (13 of 13 live invocations) so routine classification runs locally at zero per-token API cost.

### Detached outbound autopilot and 1-to-N content publishing

Outbound Autopilot runs parallel read-only research waves, checks copy against deterministic QA rules, merges Day 2+ in-thread follow-ups with Day 1 enrollments into one queue, and dispatches through a detached idempotent Gmail API sender with `flock` locking, staggered pacing, HMAC webhooks, and 6 canonical dispositions (turn ownership, Day-11 nurture, Day-14 auto-stall, and 30-day closeout).

The Content Engine converts one source item (draft, doc, or recording) into platform-native drafts across 16 channels (8 native API adapters, 2 Git MDX PR adapters with HTTP 200 checks, and 6 human-assisted packets). It pairs CUDA `faster-whisper` transcription, `ffmpeg`, and Remotion overlays with an 8-stage crash-resumable DAG, claim-hash checks, zero-self-approval publish locks, 6-point video QA quarantine, and Wilson 95% CI performance attribution.

## Skills I taught myself

- **Formal verification for business workflows.** Modeling idempotent sends, campaign dispositions, publish locks, and multi-seat agent recovery in TLA+ (`everystate`) and binding those invariants to executable Rust tests.
- **Session-bound agent telemetry.** Linking live Rex terminal panes, git worktrees, and agent hooks to SQL task state so autonomous work stays auditable end to end.
- **High-throughput SQLite WAL and Medallion SQL.** Tuning WAL checkpoints, composite indexes, and Bronze, Silver, and Gold rollups with SCD Type 2 plan targets and explicit go-live boundaries.
- **Local LLM evaluation and deployment.** Building leakage-safe certification suites for a local `llama.cpp` classifier and enforcing deterministic guardrails on structured outputs.
- **Zero-SaaS GTM systems integration.** Wiring OAuth 2.0 PKCE, Gmail Batch API, Notion delta sync, Slack Connect, OBS and Whisper call ingest, and HMAC webhook verification under strict rate limits.

## Result

Operating solo on one Gmail mailbox and $0 SaaS spend over five weeks (Nov 10 to Dec 14, 2026), output climbed every week while human effort dropped:

- **Outreach scaled while human hours shrank.** Weekly volume grew from 179 manual touches in week 1 to 375 card touches in 7.0 human hours in week 4 (53.6 touches/hr), then to 484 card touches in 3.65 human hours in week 5 (132.6 touches/hr; 445 acquisition touches across 362 unique people and 363 companies), beating the 400/week two-person team plan solo.
- **Five-week totals.** Logged 1,219 outbound touches (1,424 total 1:1 touches) across 466 people and 408 companies, 1,967 curated accounts, 5,062 contacts, 98.3% active target-list coverage, and 781 campaign touches across 486 enrolled members.
- **Content and autonomous throughput.** Grew published content from 7 to 23 posts per week (59 cumulative) in under 0.1 human hours per week of manual operations, while sustaining 536.7 cumulative parallel agent hours across 307 completed tasks and projects.
- **Scope limits at handoff.** Company social OAuth tokens, external web, product, and billing telemetry (32 of 158 metrics), and hosted multi-user auth remained unprovisioned by the organization at closeout.

## Command Center and WBR screenshots

[![Weekly Business Review slide for Outbound Reachout Touches and Outbound Touches by Channel, Week 50 (445 touches vs 400 plan).](/static/img/subconscious-gtm-wbr-outbound-touches.png)](/static/img/subconscious-gtm-wbr-outbound-touches.png)

[![GTM Command Center CRM pipeline and account detail view backed by sub-millisecond SQLite WAL reads.](/static/img/subconscious-gtm-cc-crm-funnel.png)](/static/img/subconscious-gtm-cc-crm-funnel.png)

[![GTM Command Center Operations Operating Map showing all seven workspaces, live Run Wings, and wing status badges.](/static/img/subconscious-gtm-cc-operating-map.png)](/static/img/subconscious-gtm-cc-operating-map.png)

[![GTM Command Center Marketing Studio and 1-to-N Content Engine workspace.](/static/img/subconscious-gtm-cc-marketing.png)](/static/img/subconscious-gtm-cc-marketing.png)
