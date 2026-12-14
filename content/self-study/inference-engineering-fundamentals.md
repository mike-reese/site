+++
title = "Inference engineering fundamentals"
headline = "Serving generative models from request bytes to GPU kernels"
period = "2026-10 to 2026-11"
status = "In progress (I01 to I02 active)"
focus = "Distributed serving, latency measurement, and control plane engineering"
stack = ["TensorRT-LLM", "PyTorch", "llama.cpp", "Nsight Systems", "Nsight Compute", "Locust", "Prometheus", "Grafana", "Docker"]
summary = "Self-directed LLM serving curriculum and public inspection reps verifying request-to-kernel latency, batching, and GPU memory accounting. Cut llama.cpp compute buffer memory from 328.75 MiB to 298.50 MiB with identical greedy outputs, split TensorRT-LLM 1.2.1 TTFT (35.6 ms) across 8 independent timing segments, and built a replayable inference devtools console (108 tests) alongside 5 authored notebooks (2 walked through) and 7 practice reps."
repo_label = "Public practice repo"
repo_url = "https://github.com/mike-reese/inference-engineering-practice"
order = 1
+++

## Goal and scope

I built this course to learn how generative models are served in production across single-GPU and distributed scales, with an emphasis on distributed systems and control plane engineering. The syllabus follows *Inference Engineering* (Philip Kiely, Baseten Books, 2026) and expands to 24 required modules (I01 to I22, plus I27 Kubernetes for inference serving and I35 reasoning traces), 7 extension modules (I23, I25, I26, I31 to I34), and 4 capstones (I24 and I28 to I30). Eight of the 24 required modules focus on the Kubernetes control plane.

Each module separates conceptual notebook study from blank-file engineering practice. Private course notebooks step through numbered STATE cells with pre-execution predictions, complete arithmetic, measured timelines, and interactive HTML explainers. Public practice reps live in [inference-engineering-practice](https://github.com/mike-reese/inference-engineering-practice) and cross-check every inspected value against a second independent source.

## Method and instrumentation

The course began on a GTX 1080 Ti (11 GB) running Dockerized `llama.cpp` b6500, including a custom `GGML_ALLOC_POLICY=first_fit` allocator build that lowered the compute buffer from 328.75 MiB to 298.50 MiB at context size 16,384 with identical greedy outputs. On 2026-10-30, I migrated the target environment from I02 onward to an RTX 5060 Ti 16 GB (PCIe Gen 3 x8 host, WD Black SN7100 NVMe) running TensorRT-LLM 1.2.1 as the default engine, with vLLM and SGLang slated for later comparison modules.

To link request timelines with GPU execution during study sessions, I built a local inference devtools command center in the practice repository (157 commits, 108 unit tests). It aligns HTTP request events, TensorRT-LLM iteration stats, `tshark` packet captures, Nsight Systems (`nsys`) kernels and memory copies, Nsight Compute (`ncu`) headline counters, and live NVML GPU utilization in one replayable view.

## Notebooks authored

Five module notebooks (506 total cells, 325 code cells, plus an environment check notebook) and 2 interactive HTML explainers (`I01_service_infrastructure.html` and `I01C_gpu_dataflow.html`) are authored to date.

| Module | Topic | Cells | Status in progress log |
| --- | --- | --- | --- |
| I01 | The inference request, end to end | 114 | Walkthrough closed 2026-10-22; gate open pending rep block 1 |
| I02 | Latency, throughput, and percentiles | 91 | Walkthrough closed 2026-10-23 (57 code cells, 8 predictions); gate open pending rep block 1 |
| I03 | Bottlenecks: compute against memory bandwidth | 94 | Authored, not yet walked through |
| I04 | Batching and concurrency (with overlap scheduler S14) | 106 | Authored, not yet walked through; GPU Part C verification pending |
| I05 | GPU anatomy and memory accounting | 101 | Authored, not yet walked through |

## Measured notebook experiments

Both learner experiments ran on `Qwen2.5-0.5B-Instruct` (float32, `llama.cpp` b6500, 1 slot, temperature 0, OSL 64, `cache_prompt` false) on a single shared GPU.

- **I02-E1 (tail latency under 5% long-prompt outliers).** Injecting 4,000-token prompts on 1 in 20 requests across 500-request arms raised P99 TTFT from 116.6 ms (baseline) to 709.5 ms while P50 stayed at 33.1 to 33.3 ms. Capping input length at 1,024 tokens lowered P99 to 128.2 ms. Verdict: not supported against the pre-registered rule, because capped P99 did not fall back inside the 100-request baseline spread.
- **I02-E2 (closed-loop concurrency sweep on 1 slot).** Varying concurrency across `c = 1, 2, 4, 6, 8` (200 requests per arm) held P50 engine execution time flat at 447.5 to 448.1 ms while P50 end-to-end latency scaled linearly from 451 ms (`c = 1`, 0 ms queue) to 3,661 ms (`c = 8`, 3,205 ms queue). Verdict: supported.

## Public practice reps

All 7 reps below live in [inference-engineering-practice](https://github.com/mike-reese/inference-engineering-practice) with pass checks verified against independent clocks, packet captures, or reference libraries.

| Rep | Mechanism inspected | Status | Measured result and cross-check |
| --- | --- | --- | --- |
| I01A-L1 | Chat template, token IDs, config, and post-prefill KV cache in `transformers` | Complete (2026-10-27) | Cross-checked against `llama.cpp` endpoints, `safetensors` header bytes, and `kv_cache_shape` |
| I01B-L1 | Sampler processor order, surviving tokens, and hidden repetition penalty | Complete, guided (2026-10-27) | Cross-checked against raw `generation_config.json`, recomputed logits, and `llama.cpp` sampler chain |
| I01C-L1 | Streamed completion KV reservation, token counts, and stop reasons | Complete (2026-10-28) | Reconciled against `kv_cache_shape`, tokenizer counts, client monotonic clock, and `/metrics` deltas |
| I01-L2 | Full chat stack under load (SDK, Locust, `llama.cpp`, Prometheus, Grafana, DCGM, `tcpdump`) | Complete, guided (2026-10-30) | TTFT rose +91.0 ms from ISL 64 to 1,024 across all 3 blocks; e2e stability guard failed on decode-time variation |
| I02A-L1 | Isolated streamed latency on TensorRT-LLM 1.2.1 (RTX 5060 Ti, Qwen2.5-0.5B BF16) | Complete, guided (2026-11-03) | Client TTFT 35.6 ms (prefill 27.3 ms), mean ITL 4.53 ms, split into 8 segments across client, `tshark`, and `/perf_metrics`; 5 of 5 pass checks |
| I02B-L1 | NumPy percentile methods and SciPy P50/P99 bootstrap intervals | Closed, tutor-completed (2026-11-06) | 4 of 4 numerical checks passed; no independent learner pass |
| I02C-L1 | Two streamed requests contending on 1 slot (TensorRT-LLM 1.2.1, Qwen3-8B-FP8) | Built and checked (2026-11-09) | Request B TTFT reached 2,910.8 ms against Request A 45.0 ms (1 measured pair); 3 of 3 pass checks; teach session pending |

## Current status and limits

Progress paused in mid-November 2026 when I joined Subconscious. The progress record tracks explicit completion boundaries rather than counting executed notebooks as mastery:

- I01 and I02 walkthroughs are closed, while their formal module gates stay open until the `I02C-L1` teach session and `I02-L2` load rep finish.
- Modules I03 to I05 are authored but unstarted, and I06 onward (including all Kubernetes control plane modules and published experiments IX1 to IX6) have not started.
- Local work is bounded by a single 16 GB RTX 5060 Ti on PCIe Gen 3 x8; 0.0 of 20 budgeted cloud GPU hours have been spent so far.
