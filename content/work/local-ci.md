+++
title = "Local CI, signed receipts, and zero-conflict VCS"
headline = "Replacing GitHub Actions with a formally verified, bubblewrap-isolated local CI daemon, Ed25519 receipts, offline Git mirrors, and a speculative merge train"
org = "Independent / Multi-repo infrastructure"
period = "2026"
role = "Sole author"
stack = ["Rust", "bubblewrap (bwrap)", "systemd", "nftables", "Ed25519 (ring)", "TLA+ (everystate)", "Git (merge-tree)", "btrfs / LUKS2", "sccache"]
summary = "Built a native Rust local CI coordinator, unprivileged bubblewrap worker fleet, offline Git mirror and bundle manager, and speculative merge train that retired GitHub Actions across four repositories (subconscious-gtm, pstack, choose-greatness, and this site). Root signs immutable Ed25519 receipts pinning exact commits, trees, policies, and sealed deploy digests, formally verified with 11 TLA+ invariants and 17 caught broken-variant mutations in everystate."
agentic = 0.35
order = 3
tags = ["Rust", "Hooks", "Skills"]
+++

## Problem

Running parallel coding agents across a 540k-line Rust workspace broke hosted CI in two ways at once. Cloud runners spent 10 to 20 minutes per push re-downloading crates and running cold builds, while agents queued behind moving `main` rebases burned hours repeating identical pre-merge checks on branches that never conflicted.

Self-hosted GitHub Actions runners fixed cloud latency, but left three structural weaknesses. Any GitHub outage halted local verification, workflow YAML and runner tokens stayed coupled to an external control plane, and concurrent agent worktrees could still race shared Cargo targets or ship artifacts that had been rebuilt outside CI. I wanted one local, offline-capable CI and VCS system that treats every landed commit as an auditable cryptographic fact, never rebuilds during deployment, and scales cleanly across parallel agent worktrees.

## First principles

- **Separate build execution from receipt signing.** An unprivileged worker runs repository code and tests inside a restricted sandbox. Only the root-owned coordinator hashes the sealed artifacts and signs an immutable Ed25519 receipt. A builder can never certify its own output.
- **Make cache keys invariant across jobs.** If a sandbox path or environment variable leaks `job_id` or a host target key, every run pays for a cold Rust rebuild. Canonical mount paths inside `bubblewrap` keep Cargo, `sccache`, and per-crate test caches warm across jobs while isolating repositories from one another.
- **Verify merged `main` once, never twice.** Running full CI on every feature branch before merge duplicates work and causes rebase storms. Admit clean branches into immutable Git refs early, coalesce conflict-free waves with `git merge-tree`, verify merged `main` once in isolation, and bisect failures in `O(log B)` steps while production stays pinned on the last sealed healthy bundle.
- **Never rebuild on deploy.** Deployment copies root-owned sealed bytes whose SHA-256 digests match a root-signed `landed` receipt for the exact commit and policy digest. A `review` receipt can authorize a preview, never production.
- **Prove state transitions before trusting automation.** Job serialization, contiguous `main` history, crash lease recovery, target garbage collection, and smart-gate eligibility belong in a checked TLA+ model bound to Rust property tests, not informal shell scripts.

## Approach

### Root coordinator, bubblewrap workers, and Ed25519 receipts (`local-ci`)

I built `local-ci` in Rust (`pstack/crates/local-ci`, 7.8k lines of Rust across 15 modules and 62 tests) and retired GitHub Actions workflows across all four active repositories (`subconscious-gtm`, `pstack`, `choose-greatness`, and this site) alongside the legacy Python `ci_guard.py` watcher.

The runtime splits privilege strictly across systemd units and Linux namespaces:

- **Hardened root coordinator (`local-ci-daemon.service`).** Listens only on a Unix socket (`RestrictAddressFamilies=AF_UNIX`), runs under `ProtectSystem=strict` and `NoExecPaths`, applies an `nftables` netguard before startup, records contiguous `prior_sha` to `sha` landings on `refs/heads/main`, and signs receipts with a root-owned Ed25519 key (`ring`).
- **Unprivileged isolated worker (`local-ci-runner@.service`).** Runs per job under a dedicated cgroup slice (`local-ci.slice`: `MemoryHigh=18G`, `MemoryMax=24G`, `CPUQuota=1200%`, `CapabilityBoundingSet=` empty, `PrivateDevices=yes`, `PrivatePIDs=yes`, `ProtectProc=invisible`) and launches repository steps inside `bubblewrap` (`bwrap`).
- **Canonical zero-copy sandbox caching.** Inside `bwrap`, every job mounts to `/tmp/ci/src`, `/tmp/ci/out`, and `/tmp/ci/target` with deterministic environment variables (`CARGO_HOME`, `CARGO_TARGET_DIR`, `SCCACHE_SERVER_UDS`, `npm_config_cache`). Immutable offline dependency stores (`cargo/registry/{index,cache}`, `pnpm` stores) are checked for symlinks and credential files and mounted `--ro-bind` with zero bulk copy. Unpacked `cargo/registry/src` persists inside a per-repo exclusive `flock`-leased target keyed strictly on `(scope, Cargo.lock)`, while `--tmpfs` hides peer repository targets and a read-only `sccache` partition accelerates compilation.
- **Contiguous smart gate and sealed artifact carry-forward.** When `prior_sha` already carries a root-signed sealed `Passed` receipt under the identical `policy_sha256`, `local-ci` runs diff-routed incremental checks instead of a redundant full sweep and monotonically carries forward unchanged root-owned sealed deploy bundles (`Nothing`, `Web`, or `Rust`).
- **Cryptographic receipts and gated deploys.** Every finished job produces an immutable signed JSON receipt pinning `(repo, scope, git_ref, sha, tree, prior_sha, run_id, attempt, policy_sha256, verdict, rust_sha256, web_sha256)`. Trusted deploy readers verify the signature, tree, policy digest, and binary hashes before installation. For this site, `local-ci deploy` gates Cloudflare Workers previews on `review` receipts (`--noindex`) and production deploys on `landed` receipts (`--release`).

### Offline Git mirrors, disaster recovery, and agent hooks (`local-ci vcs`)

To eliminate external VCS fragility while keeping GitHub as a clean replication target, `local-ci vcs` wraps sanitized `/usr/bin/git` (`GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL=/dev/null`, `core.hooksPath=/dev/null`, `GIT_ALLOW_PROTOCOL=file`):

- **Offline mirrors and encrypted bundle verification.** Commands `mirror`, `verify`, `bundle`, and `restore` maintain local bare mirrors on encrypted storage, export verifiable Git bundles, restore into clean directories, and confirm `git fsck --full` matches the recorded mirror SHA.
- **Divergence guards and safe replication.** `divergence` checks local `main` against fetched remote refs offline and blocks replication on any divergence. `push-remote` enforces strict fast-forward pushes with zero force-push paths.
- **Agent session hooks and escalation.** `hook-post-tool`, `hook-stop`, and `escalate` tie CI verdicts directly into Rex terminal tabs and coding-agent sessions, holding premature task closure until `landed` evidence passes and opening targeted recovery sessions on failure.

### Zero-conflict speculative merge train (`gtm-ci-core` and `gtm-checks`)

For high-concurrency multi-agent engineering in `subconscious-gtm`, I built a pure-domain speculative merge train (`crates/gtm-ci-core`, 3.4k lines of Rust) paired with landing-queue and receipt verification commands (`crates/gtm-checks`, 8.8k lines of CI and landing-queue modules) and a 500-agent benchmark harness:

- **Isolated encrypted NVMe storage.** Worktree `CARGO_TARGET_DIR` caches live on a 250 GiB LUKS2 + btrfs NVMe partition (`compress=zstd:1`) for O(1) copy-on-write target clones, physically isolated from the 150 GiB LUKS2 + btrfs CI and read-only `sccache` partition so local builds never corrupt or starve CI.
- **Immutable ref admission and multi-task stacks.** Workers branch from commits proven by root-signed Ed25519 receipts (`scripts/dev/wt.sh new`) and enqueue clean commits or linear multi-task stacks (`Vec<Member>`, one `Task:` trailer per commit) into immutable refs (`refs/land-queue/admitted/<id>`). The worktree decouples immediately without fighting moving `main`.
- **Speculative `git merge-tree` waves and `O(log B)` bisection.** A supervised timer (`gtm-merge-train.timer`) orders compatible admissions, coalesces conflict-free waves in memory onto speculative cars (`W_1..W_D`), and advances `main` optimistically for a single isolated post-merge `local-ci` pass. If a wave fails, the train bisects in `O(log B)` steps and reverts only the culprit commit. Production stays pinned to the last sealed healthy bundle via decoupled `pending_seal`, and isolated recovery runs inside zero-sudo `bwrap` sandboxes instead of root chroots.

### Formal verification (`LocalCi.tla` and `everystate`)

I specified the coordinator lifecycle and sandbox cache model in `verification/local-ci/LocalCi.tla` (466 lines) and checked it with `everystate` 0.4.1 under a hard state-space ceiling (`6,053` generated states, `2,011` distinct states with deadlock checking enabled):

| Property ID | Invariant enforced | Embedded broken variants caught |
|---|---|---|
| `V-01` | At most one job per repository is `Running` at a time. | `V-01a` |
| `V-02` | Landed `main` revisions form a contiguous `prior_sha` to `sha` chain with no gaps. | `V-02a` |
| `V-03` | Daemon crash and restart reconciles every interrupted `Running` job and reclaims its target lease. | `V-03a` |
| `V-04` | Only root signs immutable receipts, and only exact root-signed sealed `landed` evidence authorizes promotion. | `V-04a`, `V-04b` |
| `V-05` | Target GC never deletes a target directory while a job holds its exclusive `flock` lease. | `V-05a` |
| `V-06` | Canonical sandbox paths (`/tmp/ci/{src,out,target}`) and build env never leak `job_id` or host target keys. | `V-06a`, `V-06b`, `V-06c` |
| `V-07` | Immutable dependency trees reject symlinks and credential files, mount `--ro-bind` with zero bulk copy, and stay untouched. | `V-07a`, `V-07b`, `V-07c` |
| `V-08` | Unpacked `cargo/registry/src` persists in the leased target while `--tmpfs` hides peer repository targets. | `V-08a`, `V-08b` |
| `V-09` | Target directory keying depends only on `(scope, Cargo.lock)`, never on `policy_sha256` or commit SHA. | `V-09a` |
| `V-10` | Smart diff-routed landed checks run only when `prior_sha` holds a same-policy root-signed sealed `Passed` receipt. | `V-10a` |
| `V-11` | Carrying forward sealed deploy artifacts requires a valid prior same-policy sealed pass and monotonic deploy classification. | `V-11a` |

`verify.sh --check-broken --audit-verifiers` auto-discovers all 17 broken variants, confirms `everystate` catches each mutation on its exact V-id, and runs four bound Rust tests covering 128 generated job/target/env inputs and live `bwrap` + `cargo build --offline` cache reuse (`5 pass, 17 caught, 0 FAIL` in 13 seconds).

## Skills I taught myself

- **Linux sandboxing and systemd hardening.** Combining `bubblewrap` user/mount/PID namespaces, `nftables` netguards, systemd slices, `ProtectSystem=strict`, `NoExecPaths`, and capability stripping so untrusted build steps run safely on a local workstation without Docker overhead.
- **Cryptographic build attestation.** Signing canonical JSON receipt payloads with Ed25519 (`ring`), separating build workers from signing authority, and verifying sealed binary and web bundle SHA-256 digests at deploy time.
- **Formal state-machine modeling for infrastructure.** Applying tagged-sum sub-models, bisimilar summary state, and automated mutation auditing (`everystate`) to keep a full CI lifecycle and sandbox cache model inside 6,053 generated states.
- **High-concurrency Git internals and speculative merge trains.** Immutable admission refs, in-memory `git merge-tree` wave coalescing, `O(log B)` failure bisection, offline mirror/bundle verification, and CoW btrfs NVMe build-target isolation.

## Result

Retired GitHub Actions across all four active repositories (`subconscious-gtm`, `pstack`, `choose-greatness`, and this personal site), replacing hosted CI with 20.0k lines of pure-Rust local CI, offline VCS, and merge-train infrastructure (`7.8k` lines in `local-ci`, `3.4k` lines in `gtm-ci-core`, and `8.8k` lines of CI and landing-queue checks in `gtm-checks`). Every landed commit on `main` now produces a root-signed Ed25519 receipt backed by bubblewrap sandboxes, warm canonical Cargo and `sccache` caches, encrypted offline Git mirrors, and a formal TLA+ model verifying 11 invariants and catching all 17 broken-variant mutations in 13 seconds.
