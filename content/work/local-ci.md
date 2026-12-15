+++
title = "Local CI and the merge queue"
headline = "My agents were finishing faster than I could merge their work"
org = "Developer tools"
period = "December 2026"
role = "Developer"
stack = ["Rust","Git","Linux","TLA+","Ed25519"]
summary = "Every merge could make the next branch rebuild. I wrote a local CI queue in Rust to test the combined change, split a failed batch and deploy the exact files that passed."
order = 8
tags = ["Rust","Containers","Hooks"]
+++

## Problem

I had coding agents working in parallel on the [Subconscious Command Center](/work/subconscious-gtm/). They’d finish a few minutes apart. While one branch was running the full Rust checks, another would merge. Now the first one had to rebase, rebuild and run the checks again.

One report on December 13 put a number on it. The first pass took 12 minutes. The rerun took nearly eight more. We hadn’t even started remote CI.

I kept asking how I’d make this a thousand times faster. Speeding up the compiler would still leave me rebuilding the same code every time another agent finished.

## First principles

What actually needed to pass was the version we were about to ship. What if I took the changes that were ready, combined them in order and tested the result once?

I built a merge queue in Rust. It combines compatible changes and runs the expensive checks on the resulting revision. If they fail, the queue splits the batch and tries smaller groups. I wanted to catch a bad change without sending every other agent back to the beginning.

In the demo, put two failures at opposite ends of the batch. Watch how much more work the queue has to do.

<p><a class="button" href="/demos/merge-train/">Try the merge queue →</a></p>

## Approach

There were three different places I was wasting time.

- **Repeated validation.** I used Git to assemble a candidate revision without checking out every intermediate version. I held the batch until validation finished.
- **Unnecessary rebuilds.** I’d passed the commit ID to the Rust compiler as an environment variable. That made every commit look like a change to the server. Moving the ID into a generated file cut the median incremental build from 4.76 to 1.84 seconds in a three-run comparison.
- **Expensive tests.** I cached the sample media that tests kept generating and stopped rebuilding the same test database from scratch. I reduced the number of states the formal models needed to explore and put the checks in a shared worker pool.

The thing I wanted to preserve was the link between what passed and what shipped. An isolated worker builds and tests the code. A separate coordinator signs a record of the revision, policy and files. At deployment I [check that record](https://github.com/mike-reese/local-ci/blob/eedd9df2acaaf57b722382a775327e901878ca18/src/receipt.rs#L102-L172) and use those exact files. You can [change a byte in an example](/demos/merge-train/#receipt) and check the signature yourself.

## Skills I taught myself

I used TLA+ to model the release rules and then deliberately broke them. For example, what if the system accepted a successful preview build as permission to deploy to production?

I checked the [model’s 11 rules](https://github.com/mike-reese/local-ci/tree/eedd9df2acaaf57b722382a775327e901878ca18/verification/local-ci) across 2,011 distinct states. All 17 faulty versions tripped the expected checks. That gave me a way to test the design. I still run tests on the Rust implementation separately.

## Result

<h3 id="timings">Where the time went</h3>

I checked the queue records against the actual Git pushes. From December 11 through 14, 67 submissions landed in 61 pushes. Four pairs and one group of three went through together. Most of the time a single change was ready.

That made the cost of each check worth going after too. I got the Rust domain tests down from 86.7 seconds to 28.0 seconds on eight threads. The biggest improvement came from changing how I checked the formal models.

<figure class="measure" id="model-time">
<div class="measure-title">Time to check 65 TLA+ models and 532 faulty variants</div>
<div class="meter-row"><span>Original run</span><span class="meter"><i style="width:100%"></i></span><b>417.35 s</b></div>
<div class="meter-row"><span>CI · 8 threads</span><span class="meter"><i style="width:2.33%"></i></span><b>9.74 s</b></div>
<div class="meter-row"><span>16 cores</span><span class="meter"><i style="width:1.20%"></i></span><b>5.02 s</b></div>
<figcaption>The original timing and two medians after the changes. The original report didn’t list a core count. These times cover one stage of CI. The model of the queue itself is a separate test.</figcaption>
</figure>

<details>
<summary>How much work did batching save?</summary>
<p>For this page we replayed the same 500 simulated submissions in seven paired trials, one at a time and in batches of up to 32. The number of validation calls fell from 486 to 130. Both versions accepted the same 469 changes, identified the same 21 conflicts and caught the same ten injected failures.</p>
<p>The batched simulation actually took longer. It made 2,654 merge attempts instead of 563, and validation in the simulation was a cheap lookup. The trade depends on how much it costs to run your real checks.</p>
</details>

I published [the Local CI coordinator and its tests](https://github.com/mike-reese/local-ci). The application benchmarks above came from the larger workspace where I used it.
