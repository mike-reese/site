+++
title = "Subconscious GTM Business Unit"
headline = "Building a custom Rust + Three.js GTM Command Center, automated WBR, and autonomous outbound engine from zero"
org = "Subconscious"
period = "2026–present"
role = "Technical Partnerships & Growth"
stack = ["Rust", "SQLite (WAL)", "HTML", "TypeScript", "Three.js", "Preact", "SVG", "Kev-4B (llama.cpp)", "TLA+"]
summary = "Active project at Subconscious.dev. Built and operated the GTM business unit from zero on $0 SaaS budget. Scaled solo outreach from 179 manual touches in week one to 445 acquisition outbound touches reaching 362 unique individuals across 363 companies in week five (214% of solo quota; 1,191 total outbound touches across 463 people and 405 companies since Nov 10), while curating 1,967 accounts, 5,062 contacts, 56 VoC observations, 182 research signals, and 59 content assets under single-mailbox and manual-social access limits. Built the supporting 7-workspace Rust + Three.js Command Center in-house (3,481 commits, 490.8k Rust LOC, 65.2k TS/CSS LOC, 65 TLA+ models, 470 formal binding tests, 144-metric Medallion OLAP, 56-slide WBR engine)."
agentic = 0.7
tags = ["Rust", "Frontend", "Skills"]
+++

![Subconscious](/static/img/subconscious-logo.png)

[![Subconscious GTM Flywheel from the Weekly Business Review. Growth sits at the center; proof creates informed buyers, calls and product usage surface objections and results, and those results strengthen proof. Growth and proof lower the acquisition cost structure to fund wider reach.](/static/img/subconscious-gtm-flywheel.png)](/static/img/subconscious-gtm-flywheel.png)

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

### GTM execution inputs on $0 SaaS budget and current access limits

Every tool, workflow, and metric exists to multiply controllable GTM inputs without paid SaaS spend (zero HubSpot, Apollo, Clay, Sales Navigator, sequencer, or paid enrichment subscriptions). Since joining Subconscious on November 10, 2026, I have executed daily solo outreach while building the automation that lifted weekly reach past the two-person team plan (400 touches/week) on a single mailbox:

| Period | Acquisition outbound touches | Total 1:1 GTM touches | Unique people reached | Unique companies contacted | Solo weekly quota pacing | Operating mode |
|---|---:|---:|---:|---:|---:|---|
| Week 1 (Nov 10 to 14) | 179 | 179 | 121 | 90 | 90% | Manual solo outreach across LinkedIn, email, and X during v0.01 build |
| Week 4 (Nov 30 to Dec 6) | 335 | 414 | 235 | 237 | 167% | Automated outbound prep and detached Gmail sender go-live (237 net-new companies) |
| Week 5 (Dec 7 to 12) | 445 | 513 | 362 | 363 | 214% | Outbound Autopilot, staggered full-day pacing, and Workbench (exceeded 400/wk team target solo) |
| Trailing 14 days (Nov 30 to Dec 13) | 780 | 927 | 379 (Dec MTD) | 381 (Dec MTD) | 193% (Dec MTD) | 746 email touches + 34 LinkedIn touches; 385 contacts/companies sent via campaigns |
| Cumulative (Nov 10 to Dec 12) | 1,191 logged outbound | 1,388 total logged | 463 | 405 | Continuous | 795 email, 291 LinkedIn, 66 Slack, 39 X outbound touches |

Alongside direct outreach, my productive GTM inputs and reusable assets on $0 software spend include:

- **Structured CRM and campaign inventory.** 1,967 accounts and 5,062 contacts researched and maintained in local SQLite WAL, with 3 active multi-step outbound campaigns (486 enrolled members, 780 campaign touches sent).
- **Voice of the Customer and market research.** 56 structured Voice of the Customer observations coded across 12 themes, 182 harvested content research signals, 59 content assets in Marketing Studio, a 50-provider offer and friction audit, and a 53-slide Theory of Constraints operating plan iterated across 47 revisions.
- **Automated leadership governance.** 113 of 144 validated OLAP metrics running live from append-only logs into a frozen 56-slide, 7-section weekly business review deck (81 charts).

**What access is still limited.** Reaching 362 unique people in a single week happened under real operational constraints that cap volume and full-funnel visibility today:

- **Single-mailbox sending cap and zero paid tools.** Automated email runs through one Google Workspace Gmail account under Google's per-mailbox pacing limits, with zero paid sending domains, lead databases, or third-party enrichment APIs.
- **Manual social capture and unprovisioned publishing APIs.** LinkedIn and X still have no live inbound or DM API access; capture depends on manual archive exports dropped into the ingest folder, and social outreach is sent manually through the workbench (34 of 780 trailing-14d acquisition touches). Native publishing adapters for LinkedIn, X, YouTube, Resend, and owned-web blog Git PRs are implemented in code, but OAuth and Git credentials are not yet provisioned (0 credentialed publishing accounts live; X API audit pending).
- **External web, product-usage, and billing telemetry not yet connected.** 31 of 144 OLAP metrics remain in `Awaiting Telemetry Instrumentation` because website pageviews and form events (`subconscious.dev`, 0 web events ingested), platform API usage logs, billing feeds, and paid ad channels are not yet wired into the CRM.
- **Single-workstation hosting and no softphone yet.** The Command Center runs locally on one Linux workstation rather than hosted multi-user cloud infrastructure, so multi-rep Google Workspace SSO and an embedded WebRTC softphone remain ahead.

### Execution velocity, outreach while building, and CRM latency

From Day 1 at Subconscious (November 10, 2026), I ran live outbound outreach alongside the engineering build and GTM strategy instead of waiting for finished tools:

| Track | Measured output | Timeframe |
|---|---|---|
| Initial CRM + Three.js UI (`v0.01`) | Backend, Notion stored-base sync, Axum HTTP + SSE server, TS codegen, 3D WebGL funnel (204 commits) | 48 hours (Nov 11 to 12) |
| Core CRM, 7-stage router, and TLA+ cutover | 2,825 commits, 70 SQL migrations, 25 TLA+ models, 97 formal binding tests, 6 connector families | 12 active build days (Nov 11 to 24) |
| Live outbound while building | Ramped from 179 manual touches (Week 1) to 335 (Week 4) and 445 acquisition touches reaching 362 people / 363 companies in Week 5 (214% of solo quota; 1,191 outbound touches across 463 people / 405 companies cumulative) | Continuous during build |
| Market audit & operating system | 50-provider offer/friction audit, Operating Playbook, Infra Build Spec, 26-project Ops Plan | 10 days (Nov 18 to 28) |
| Operating deck & live WBR deck | 53-slide deck across 47 saved revisions (13-gate automated terminology linter) + 8-slide WBR deck across 8 revisions | 4 days (Nov 24 to 28) |
| 10-stage funnel, Command Center, OLAP WBR, and autonomous outbound | 2,854 total commits, 80.6k lines of Rust, 12.7k lines of TS/CSS, 79 migrations, 27 TLA+ models, 116 formal binding tests, 47 locked OLAP metrics, 28-slide automated WBR exporter, multi-campaign outbound prep + bulk Gmail batch sync | 3 days (Dec 1 to 3) |
| Fork-and-Converge pipeline, pure-Rust WBR, Voice of the Customer, and detached outbound sender | 2,986 total commits, 144.6k lines of Rust, 18.5k lines of TS/CSS, 103 migrations, 33 TLA+ models, 217 formal binding tests, 87 OLAP metrics, 43-slide 7-section pure-Rust WBR deck, drag-and-drop LayoutBuilder, 30-day closeout lifecycle, and detached idempotent Gmail sender | 3 days (Dec 4 to 6) |
| Marketing Studio, Signals, Operating Map, live 3D Factory, pure-Rust checks, and autonomous recovery | 3,481 total commits, 490.8k lines of Rust, 65.2k lines of TS/CSS, 168 migrations, 65 TLA+ models, 470 formal binding tests, 144 OLAP metrics, 56-slide 7-section WBR deck (81 charts), 7 Command Center workspaces, pure-Rust `gtm-checks`, isolated self-hosted CI, and multi-seat recovery brokers | 7 days (Dec 7 to 13) |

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

I migrated the team off Notion onto `subconscious-gtm`, a single-writer Rust service on SQLite WAL with append-only history triggers and a separate rebuildable SQLite marts database. We built every layer ourselves instead of stitching together HubSpot, Clay, Apollo, Tableau, and Zapier, keeping the whole system on $0 SaaS spend and one typed HTTP JSON API shared by both humans and agents.

All ingestion runs through one seven-stage state machine (Arrive, Resolve, Enrich, Decide, Propagate, Review, Push) on one router, one runner, and one writer, formally verified with 65 TLA+ models (`everystate`) and 470 Rust binding tests. A local open-weight decision model (Kev-4B on `llama.cpp`, loopback only) classifies account state, two-gate lead qualification, call type, closed-lost reason, Slack Connect channel relevance, and post relevance without sending CRM text to external APIs, calibrated and certified across all 13 live invocations through a Rust evaluation suite (`EvalExposureProtocol.cfg`, `V-708`) with Bronze-to-Gold eval marts.

Every channel implements one typed `SourceAdapter` contract so adding a channel adds a parser, not a parallel pipeline:

- **Notion.** Zero-schema-change two-way delta sync (>100x faster planning, saturating the 3 req/s API limit) with approval-gated write-back, stored-base conflict detection, bulk-change holds, and schema drift checks.
- **Gmail.** Read-only OAuth capture using Google's HTTP Batch API (`POST /batch/gmail/v1`) with incremental skip of already-landed message IDs, cached token expiry checks, and per-part 403/429 retry, separated from an approval-gated outbound send grant.
- **Google Calendar, Meet, and OBS call ingest.** Event, attendee, post-call transcript capture, and automated OBS call recording ingest (`CallRecordingIngest.cfg`) with local Whisper transcription, agent classification, discovery-call summary validation, Slack DM delivery, and customer-only filtering.
- **Slack Connect.** First-class channel adapter storing customer channels, classifying relevance through the local decision model, gating customer-only Slack touches, and linking external trial activity directly into account timelines.
- **LinkedIn.** Archive connector capturing direct messages, outbound invitations, accepted connections, posts, comments, and reactions, paired with name-and-company account matching.
- **X, GitHub, and watched company news.** X archive connector for posts and direct messages, plus ranked GitHub engager and watched company-news signal capture wired through `SourceAdapter` into Signals, CRM, Outbound, and Content.
- **Affiliate and structured drops.** Channel-agnostic affiliate connector registry, JSONL drops, manual review entries, and logged outbound sends.

### In-house multi-workspace GTM Command Center (shipped)

Rather than scattering CRM, BI dashboards, content operations, signal triage, campaign queues, and agent ops across separate SaaS tools, we designed and built the GTM Command Center as one single-window application over the same Rust backend. A persistent 7-workspace SPA shell routes between Operations, CRM, Signals, Outbound, Marketing, Analytics, and WBR over a pausable Three.js WebGL 3D funnel arranged in a branched Fork-and-Converge topology, paired with workspace-scoped hotkeys, a historical time scrubber, a drag-and-drop `LayoutBuilder` for custom WBR slide grids and Saved Dashboards, a review queue, undo history, zero-shift layout stability, and agent stop controls.

- **Operations, Operating Map, and live 3D Factory.** Ships the Mega-Complex Operating Map across 14 capability wings and a 4-layer work taxonomy, quarterly Strategy Card with 1-page PDF export, Daily Tasks with deterministic lead follow-ups, Weekly Workload, Today Timeline (`CalendarAvailabilityAdapter`), Agent Jobs ledger (`/operations/jobs`), Morning Updates, zero-flag `q` intake routing (`/ingest/intake`), and a live 3D Factory view tracing CRM moves, Build-and-Run handoffs, repair drones, and Git evidence.
- **Marketing Studio and Content Engine (`/marketing`).** Unites a Creative Testing Calendar, Hormozi Component Vault, 4-stream `ResearchSignalAdapter`, 6-point video audit gate with `PermutationStitcher` and brand-locked Remotion rendering, an 8-stage `ContentSlingEngine` DAG (`ContentSling.cfg`), an orthogonal publish outbox (`ContentPublish.cfg`) with native X, LinkedIn, YouTube, and Resend OAuth PKCE adapters, Wilson component scoring, and closed-loop fatigue feedback.
- **Signals workspace (`/signals`).** Routes ranked GitHub engagers, trend feeds, and watched company news through Morning Review, versioned decision gates (`SignalRouting.cfg`, `SignalDelivery.cfg`), and durable handoffs into CRM, Outbound, and Marketing Studio, tracked end-to-end across 11 attribution charts.

Every UI screen calls the same typed `gtm call` ops and generated TypeScript bindings (`gtm codegen`) that our CLI tools and agents call. There is no shadow admin layer and no private database bypass.

### Automated WBR, Medallion OLAP analytics, and custom SVG charts (shipped)

Every touch lands in an append-only activity log with direction, channel, thread, participants, and full content. Database triggers write every status transition to `account_status_history` across a branched Fork-and-Converge topology of 11 canonical CRM stages (14 total with Pre-CRM content, website, and lead-sourcing stages). A Medallion OLAP pipeline rebuilds 144 validated metrics on demand (`metric_registry.json`, `analytics.wbr_pack`, `analytics.catalog`, `analytics.chart`), with per-metric go-live boundaries and append-only SCD Type 2 plan targets managed through one unified `GoLiveAdapter`:

- **Stage duration and movement (`mart_status_stay`, `mart_status_move`, `mart_conversion`).** Exact entry time, exit time, days spent per stage, and forward or backward transitions with creation rows pinned first, plus `closed_lost_reason` marts and an auto-activating close-rate gate.
- **Weekly and monthly funnel snapshots (`fct_funnel_weekly_snapshot`, `fct_funnel_monthly_snapshot`).** Point-in-time stage and disposition counts rebuilt mechanically from history across MECE Gold touch facts (`fct_touch`, `fct_outbound_reach`, `fct_conversation_turn`) and 5 nurture engagement metrics.
- **Velocity, trial conversion, and channel quality (`mart_ttfc`, `mart_ctc`, `mart_response`).** Time to First Call, Qualified-to-Trial and Call-to-Conversion backed by issued `trial_grant` credit rows, two-gate lead qualification channel quality, and separate acquisition outbound vs. overall reply rates.
- **Content, Signals, and model eval marts.** Content Performance Medallion, Modular Component Attribution (`mkt_component_leaderboard`), 11 Signals performance attribution charts anchored to consumption and enrollment receipts, and Bronze-to-Gold Kev-4B decision-model eval marts.
- **Operational capacity, quota telemetry, and Voice of the Customer (`CapacityEffortPipeline.cfg`, `QuotaProviderAdapter`, `gtm voc`).** Direct provider quota endpoint polling with Direct Source Authority guards, recurring team capacity schedules, workstation focus and effort attribution (`EffortAttributionAdapter`), Human Friction overdue parity, and row-level Voice of the Customer blockers and verbatim quotes wired from Bronze to Gold into WBR slides.
- **Campaign and touch cadence (`fct_campaign_enrollment`, `fct_campaign_touch`, `mart_reach`, `mart_touch`, `mart_stalled`).** Step-level delivery, reply attribution, and 48-hour SLA stall detection.

To render those metrics cleanly in both the browser and leadership decks, we moved the entire Working Backwards SVG and HTML chart renderer into pure Rust (`gtm analytics export` with `SlotProfileAdapter` and `LayoutAdapter`) and replaced all Python verification scripts with the 70.9k-line pure-Rust `gtm-checks` crate, an `ImpactPlan` smart verification router, and an isolated self-hosted GitHub Actions runner (`CiRunnerFailover.cfg`) with Cargo target leasing. Reactive debounced mart refreshes trigger atomic systemd path exports (`gtm-wbr-export.path` plus static CID TrueType PDF rendering) to build and freeze the canonical 56-slide, 7-section customer-journey WBR deck (81 WBR charts, Page-1 Flywheel, 6 Master Pipeline spotlights, Weekly SLA Exceptions, and historical week selector) and Saved Dashboards directly from SQLite marts with zero manual spreadsheet edits.

[![Theory of Constraints applied to GTM: total throughput equals the narrowest stage, and widening that stage lifts total pipeline output until a new stage becomes the constraint](/static/img/subconscious-gtm-toc.png)](/static/img/subconscious-gtm-toc.png)

[![Full linear throughput flow from market entry through Pre-CRM content and website capture across the Identity Wall into the canonical CRM stages and paid revenue expansion](/static/img/subconscious-gtm-throughput.png)](/static/img/subconscious-gtm-throughput.png)

[![Automated Weekly Business Review telemetry: auto-capture connectors feed an append-only activity log and auto-rebuilt summary tables, backed by four data-integrity guardrails and direct leadership audit access](/static/img/subconscious-gtm-wbr-telemetry.png)](/static/img/subconscious-gtm-wbr-telemetry.png)

### Autonomous multi-campaign outbound automation, nurture, and self-healing recovery (shipped)

Manual outreach preparation does not scale past 50 accounts a day without degrading research quality or risking duplicate sends. We encoded outbound as a first-class, formally verified set of state machines inside `subconscious-gtm` (`Campaign.cfg`, `OutboundAutopilot.cfg`, `OutboundOwnership.cfg`, `OutboundSender.cfg`, `OutboundSenderLifecycle.cfg`, `EnrollmentBackoff.cfg`, `LeadDisqualReenroll.cfg`) backed by versioned verified templates, a singular `ChannelRegistry`, the top-level `/outbound` Command Center workspace, and native Rust CLI commands:

- **Unified daily outbound queue and workbench (`/outbound`, `outbound.queue.daily`, and `gtm outbound queue`).** Merges due Day 2+ follow-ups (inheriting Gmail `thread_ref` for in-thread replies with formal invariant `V-358`), enrolled Day 1 touches, and spillover across all active campaigns from one source of truth, paired with an authenticated `/outreach/workbench`, `SignalOrigin` lineage, enrollment uniqueness, intake cutoff policies, and global cross-campaign email backoff.
- **Outbound Autopilot and nurture lifecycle (`gtm outbound prep run`, `TurnOwnership`, `gtm outbound lifecycle`).** Reconciles sent mail and replies, fans out parallel read-only research agents in bounded waves, runs deterministic QA against locked templates, and governs 6 canonical dispositions with Day-11 cold nurture handoff, Day-14 auto-stall, warm graduation, P1 re-engagement, 30-day closeout, and 90-day re-enrollment, all instrumented in `/operations/jobs`.
- **Detached idempotent Gmail API sender (`gtm outbound send`).** Runs detached sends behind a single-instance flock lock, atomic sending intent and sent ledger, Gmail Sent checks, full-day staggered pacing, seed placement probes, formatting holds, automatic DSN bounce stops, a read-only `watch` monitor, and HMAC-SHA256 signed completion and failure webhooks.
- **Bulk Gmail Batch API and fast local propagation.** Replaced sequential `GET /threads/{tid}` loops with bulk `POST /batch/gmail/v1` (25 messages per batch, keep-alive agent, shared `ApiRateLimiter`, per-part 403/429 retry) plus incremental skip of known `raw_item` refs, cutting warm incremental sync of 164 messages from 142 s to 0.42 s (339x faster) and cold full backfill to 12.2 s under Google's 250 quota-units/second limit. Reordered `Runner` stages (`Resolve`, `Decide`, `Propagate`, `Enrich`) and wired post-`Propagate` `outbound.reconcile` so sent emails clear the queue immediately.
- **Autonomous multi-seat incident recovery and review triage.** `DailyOutboundQueue` blocks handoff on failed `source_run` capture imports, `ReviewQueueAdapter` and `ReviewBotDecision.cfg` support shadow-mode CRM review sweeps, and an autonomous recovery pipeline backed by 11 recovery TLA+ models (`RecoveryGate.cfg`, `RecoveryBinding.cfg`, `RecoveryProgress.cfg`, `RecoveryQuota.cfg`, `RouterRepair.cfg`, and peers) routes linked operational P1s through isolated Codex and Claude model-only brokers against pinned remote-free Git mirrors, validates repair reports independently, lands verified fixes through the serialized `main` queue, and publishes a Recovery Digest to System Alerts and Morning Updates.

### Build timeline (append-only)

This log is strictly additive. Each shipped milestone appends a dated entry below so both people and AI agents can trace the real pace of the build from day one.

| Date | Shipped milestone |
|---|---|
| 2026-11-10 | Joined Subconscious in Technical Partnerships & Growth and started live daily outbound across email, LinkedIn, and X alongside system design. |
| 2026-11-11 to 2026-11-12 | Built `subconscious-gtm` `v0.01` in 48 hours (204 commits): single-writer Rust + SQLite WAL backend, Notion stored-base sync, Axum HTTP and SSE server, TypeScript codegen, and Three.js WebGL 3D funnel. |
| 2026-11-13 to 2026-11-14 | Added Gmail, Google Calendar, LinkedIn, and X connectors, local Kev-4B decision model (`llama.cpp`) for account status classification, approval-gated Notion write-back, and headless enrichment. |
| 2026-11-16 to 2026-11-23 | Unified all ingestion onto the 7-stage state machine (Arrive, Resolve, Enrich, Decide, Propagate, Review, Push), cut `Propagate` live, and deleted legacy placement paths. |
| 2026-11-18 to 2026-11-28 | Completed 50-provider offer/friction audit, Operating Playbook, Infra Build Spec, 26-project Ops Plan, 53-slide operating deck (47 revisions, 13-gate terminology linter), and `everystate` TLA+ verification suite (25 models, 97 formal binding tests). |
| 2026-12-01 | Shipped 10-stage `journey_status`, call and `trial_grant` schema, TTFC and CTC marts, post-call Google Meet transcript ingestion (`upload-meet-transcript.py`), and live Slack Connect capture. |
| 2026-12-02 | Shipped the 47-metric Medallion OLAP pipeline, custom Working Backwards SVG chart engine, deterministic 28-slide WBR HTML/PDF exporter (`export-wbr.py`), multi-workspace Command Center SPA shell, channel-agnostic affiliate registry, and first-class SQLite campaigns with TLA+ verification (`Campaign.cfg`). |
| 2026-12-03 | Shipped versioned verified Day 2+ campaign templates, single-command `gtm-outbound-prep` parallel research workflow + weekday 07:00 Pacific timer, unified `gtm-outbound-queue` handoff for Grokbot, bulk Gmail Batch API + incremental skip (339x faster warm sync), fast `Propagate` auto-reconcile, fail-closed capture guards, and automatic `sling.create` root-cause incident escalation. |
| 2026-12-04 | Collapsed outbound prep and queue levers into native Rust `gtm outbound` CLI; shipped detached idempotent Gmail API sender (`OutboundSender` and `OutboundSenderLifecycle` TLA+ models, flock lock, bounce stop, HMAC-SHA256 webhooks, `watch` monitor), campaign enrollment uniqueness and global cross-campaign backoff (`EnrollmentBackoff.cfg`), branched Fork-and-Converge pipeline (`inbound_received`, Pre-CRM web/form and lead-scraper telemetry, `StageAdapter`), operational capacity and token telemetry (`CapacityEffortPipeline.cfg`, `telemetry_sync.py`, `capacity_materialize.py`), reactive debounced mart refresh with systemd path-triggered WBR export, `NotificationHub` + `review_triage.py`, replay/ingestion speedups (content-addressed model cache, `router_entry_key` index, `ReplayGateLease.cfg`), and incremental deploy builds. |
| 2026-12-05 | Moved the full WBR and dashboard SVG/HTML renderer into pure Rust (`gtm analytics export`, `SlotProfileAdapter`), enforced a Rust-first Python boundary and automated chart geometry checks in CI, shipped durable `LayoutAdapter` multi-chart grids with a drag-and-drop `LayoutBuilder` and Saved Dashboards in the Command Center, added local decision-model Slack Connect classification with customer-only touch gating, and enforced `trial_grant`-backed `Trials Ascended` and Silver/Gold divide-by-zero boundaries. |
| 2026-12-06 | Promoted the canonical 43-slide, 7-section customer-journey WBR deck (55 charts, Page-1 three-loop diagram, 6 section overview spotlights, weekly SLA exceptions) on 87 validated metrics, unified `GoLiveAdapter` (per-metric launch epochs and SCD Type 2 plan targets) and `AgentAccountAdapter` (`gtm agent-account`), shipped the 30-day sales-cycle closeout timer with `closed_lost_reason` taxonomy and 90-day re-enrollment (`LeadDisqualReenroll.cfg`), wired row-level Voice of the Customer (`gtm voc`) medallion marts and WBR slides, unified MECE Gold touch facts, and added property test matrices across email alias, bounce, Notion conflict, and dedup boundaries (2,986 commits, 144.6k Rust LOC, 103 migrations, 33 TLA+ models, 217 formal binding tests). |
| 2026-12-06 to 2026-12-07 | Shipped the Operations workspace (Content Calendar, Weekly Workload, Daily Tasks with deterministic lead follow-ups, quarterly Strategy Card with 1-page PDF export), zero-schema-change two-way Notion delta sync (>100x faster planning, saturating the 3 req/s API limit), `ReviewQueueAdapter` and `ReviewBotDecision.cfg` with shadow-mode CRM review skills, external integrations feature map and drift checker, isolated self-hosted GitHub Actions runner (`CiRunnerFailover.cfg`) with failover watchdog, Rust decision-model evaluation suite (`EvalExposureProtocol.cfg`, `V-708` certifying all 13 live Kev-4B invocations) with calibrated two-gate lead qualification and eval OLAP marts, automated OBS call recording ingest (`CallRecordingIngest.cfg`, Whisper transcription, discovery summary validation, Slack DM), and frozen completed weekly WBR PDFs with historical week selector. |
| 2026-12-08 | Promoted top-level `/marketing` Marketing Studio (Creative Testing Calendar, Hormozi Component Vault, `SlingWorkbenchView`, `ReviewDrawer`, `SyndicationView`), full Content Engine (`ContentAdapter`, FTS5, `BlobStore`, 4-stream `ResearchSignalAdapter`, 6-point video audit gate + `PermutationStitcher` + brand-locked Remotion, 8-stage `ContentSlingEngine` DAG with `ContentSling.cfg`, orthogonal publish outbox with `ContentPublish.cfg`, native X/LinkedIn/YouTube/Resend OAuth PKCE adapters, Wilson component scoring, fatigue feedback, and Content Performance + Component Attribution marts), Mega-Complex Operating Map across 14 capability wings (`CapabilityWing.cfg`) and 4-layer work taxonomy, zero-flag `q` intake router (`/ingest/intake`), Outbound Autopilot (`OutboundAutopilot.cfg`) with `/operations/jobs` ledger, and 6 canonical dispositions with `TurnOwnership` ladder, Day-11 cold nurture handoff, Day-14 auto-stall, warm graduation, P1 re-engagement, and 5 nurture WBR metrics. |
| 2026-12-09 | Shipped staggered full-day outbound pacing, seed placement probes, `thread_ref` backfill with formal invariant `V-358`, authenticated `/outreach/workbench` with same-origin Mark Sent, live outbound QA and send outcome rollups (`V-425`), and the `verify-command-center` real-app verification suite. |
| 2026-12-11 | Replaced all Python verification scripts with the pure-Rust `gtm-checks` crate (70.9k LOC), shipped the `ImpactPlan` smart verification router, serialized local landing queue, per-crate Rust test cache, 10x analytics-charts speedup, and UTC timestamp SQL migrations (`YYYYMMDDHHMMSS`); promoted top-level `/outbound` Command Center workspace; completed Content Engine Spine A/B overhaul (`ContentTopic.cfg`, `AsyncJobManager`, 1-to-N LLM slicer, Single-Gate-2 publish bridge, `MetricsPollAdapter`); built the live 3D Factory view inside Operations projecting CRM stages, wing processes, handoffs, repair drones, and Git evidence; wired ranked GitHub engager and watched company-news signal capture across CRM, Outbound, and Content; launched the isolated offline Codex recovery broker with remote-free Git mirrors; and shipped direct provider quota polling (`QuotaProviderAdapter`), `CalendarAvailabilityAdapter` Today Timeline, `EffortAttributionAdapter` post-commit task auto-close, unified Human Friction marts, and zero-shift layout stability across all workspaces. |
| 2026-12-12 to 2026-12-13 | Shipped the top-level `/signals` workspace with Morning Review, versioned decision gates (`SignalRouting.cfg`, `SignalDelivery.cfg`), durable workspace handoffs, and 11 Signals performance attribution charts; expanded autonomous multi-seat incident recovery across attested Codex and Claude model-only brokers with 11 recovery TLA+ models, independent repair validation, automatic `main` landing, Recovery Digest, and Morning Updates; added live Build-and-Run Factory evidence tracing with cached query plans and single partial-index wing summaries; and shipped isolated CI Cargo target leasing, verified build reuse, runtime-dispatched SHA-256 cache verification, and health-bounded shadow publication (3,481 commits, 490.8k Rust LOC, 65.2k TS/CSS LOC, 168 migrations, 65 TLA+ models, 470 formal binding tests, 144 OLAP metrics, 56-slide WBR deck). |

### Outreach ramp and GTM Command Center roadmap

Starting from 179 manual solo outbound touches in week one and scaling to 445 acquisition outbound touches (513 total 1:1 GTM touches, 362 unique people reached across 363 companies) in week five on one Gmail mailbox, the operating plan removes the remaining access bottlenecks while expanding the CRM into a hosted, single-window **GTM Command Center** behind one typed HTTP JSON API:

1. **Hosted multi-user Command Center and phone.** Google Workspace SSO, multi-rep sync, and an embedded Twilio WebRTC softphone with automated transcripts unified alongside Google Meet and OBS call ingest.
2. **Pre-CRM web analytics and offer capture.** Website event telemetry and web-to-CRM form capture routing qualified inbound buyers directly into the pipeline to unlock the 31 metrics currently awaiting telemetry instrumentation.
3. **Provisioned social publishing and Cloudflare R2 media bank.** Provisioning OAuth credentials for LinkedIn, X, YouTube, and Resend plus R2 storage for 1:1 sales cards, proof assets, and weekly technical webinars connected to the shipped Marketing Studio engine.
4. **Product usage, unit economics, and parity-gated scale.** Joining platform usage and unit economics across a four-dimension breakdown (segment, company size, use case, and channel), and gating every automated workflow strictly on matching human output parity.

The business unit executes this Theory of Constraints operating process and custom stack for Subconscious.dev.

## Skills I taught myself

- **Theory of Constraints operating systems** applied to B2B GTM pipelines, capacity math, Work in Progress limits, and WBR governance.
- **Formal state-machine verification with TLA+** (`everystate`) bound directly to a production Rust ingestion, analytics, outbound, content, signals, CI, and autonomous recovery stack (65 models, 470 formal binding tests).
- **Custom SVG data visualization and Three.js WebGL** rendered in pure Rust and layered under a 7-workspace TypeScript and Preact shell with a live 3D Factory view, Mega-Complex Operating Map, and drag-and-drop `LayoutBuilder` over live server-sent events.
- **Sub-millisecond SQLite and Medallion OLAP engineering** covering WAL tuning, NVMe fsync benchmarking, trigger-driven history, 144 validated metrics, SCD Type 2 plan targets, Signals and Content attribution, Voice of the Customer marts, and deterministic WBR PDF rendering.
- **Local LLM serving, isolated CI, and autonomous agent orchestration** covering eval-certified `llama.cpp` serving (Kev-4B, 13/13 live invocations), isolated self-hosted GitHub Actions runners with Cargo target leasing, pure-Rust verification (`gtm-checks`), bounded parallel research workflows, bulk HTTP batch sync, and multi-seat model-only recovery brokers.

## Result

In under five weeks from joining Subconscious on $0 SaaS budget, I built and operated the GTM business unit solo while scaling outreach from 179 manual touches in week one to 445 acquisition outbound touches (513 total 1:1 GTM touches) reaching 362 unique individuals across 363 companies in week five (214% of solo weekly quota, exceeding the 400/week two-person team touch plan on a single Gmail mailbox). Across the full window since November 10, I logged 1,191 outbound touches reaching 463 unique people across 405 companies, curated 1,967 accounts and 5,062 contacts, coded 56 Voice of the Customer observations, harvested 182 research signals, built 59 content assets, audited 50 competing providers, and iterated a 53-slide operating plan across 47 revisions, all without paid CRM, sequencer, or enrichment tools and while social APIs, external web and product telemetry (31 of 144 metrics), and hosted multi-user access remain limited. Starting from a 48-hour v0.01 Rust + Three.js CRM, the supporting stack now spans 3,481 commits, 490.8k lines of Rust (including the 70.9k-line pure-Rust `gtm-checks` verifier) with 0.005 ms p95 lookups, 65.2k lines of TypeScript and CSS, 168 SQL migrations, 65 TLA+ models, 470 formal binding tests, a 7-workspace Command Center (Operations, CRM, Signals, Outbound, Marketing Studio, Analytics, and WBR), a 144-metric Medallion OLAP pipeline (113 live) with a frozen 56-slide automated WBR exporter (81 charts), an 8-stage Content Engine, detached outbound autopilot with 339x faster warm Gmail batch sync and >100x faster two-way Notion delta sync, isolated self-hosted CI, and autonomous multi-seat incident recovery.

## Planned command center and operating slides

Sample architecture slides from the Subconscious GTM operating presentation (conceptual models only, no live CRM figures).

[![Full-funnel analytics model joining content, landing pages, CRM stages, and customer retention into CAC and LTGP:CAC > 3:1 across a four-dimension breakdown](/static/img/subconscious-gtm-analytics.png)](/static/img/subconscious-gtm-analytics.png)

[![Planned GTM Command Center end-state infrastructure: external connectors feed a hosted four-workspace Rust single-writer app with SQLite WAL, Cloudflare R2 media storage, automated backups, and one typed API for agents](/static/img/subconscious-gtm-infra.png)](/static/img/subconscious-gtm-infra.png)
