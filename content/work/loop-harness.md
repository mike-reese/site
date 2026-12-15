+++
title = "Coordinating coding agents at Matchpoint"
headline = "Moving beyond Shopify meant changing 20 repositories"
org = "Matchpoint Intelligence"
period = "Summer 2026"
role = "Founder"
stack = ["Python","SQLite","Git worktrees","Codex","Claude Code"]
summary = "I wrote a scheduler so agents could work in parallel on a migration across roughly 20 repositories. It tracked which changes depended on each other and checked each branch before releasing the next job."
order = 3
tags = ["Python","Evals","Hooks"]
+++

## Problem

At Attachments King I built software to tell a shopper [what fit their machine](/work/compatibility-engine/). I could do a lot of things the easy way because I knew every order would come through our Shopify store.

Then one of our competitors asked to buy the software. I started Matchpoint and sold the technology to companies I’d been competing with. A dealer looking up a part at the counter had no reason to care what Shopify called a product.

The math already worked independently. The code that described a product, connected a store and processed catalog updates was still tangled up with the storefront. Getting that right meant changing about 20 repositories.

## First principles

I was spending time figuring out which changes I could hand off to a coding agent. If the new catalog interface wasn’t ready yet, an agent working on the importer would have to guess what it looked like. Meanwhile, a change in a separate part of the system could be done by lunch.

That sounded a lot like scheduling a build. I gave each change a list of prerequisites and a test for completion. The work orders formed a directed acyclic graph. Anything whose prerequisites had merged could start.

<p><a class="button" href="/demos/agent-queue/">Run a change across two repositories <span aria-hidden="true">→</span></a></p>

## Approach

I built a Python scheduler backed by SQLite. It gave Codex and Claude Code separate Git worktrees. A fresh agent checked the implementation against the work order and sent it back if it failed. Another agent decided when to stop. I let the system merge into development and kept production approval for myself.

[![The scheduler selects eligible work, assigns the change, checks it and either returns it for another pass or merges it into development.](/static/img/loop-harness-work.png)](/static/img/loop-harness-work.png)

### What counted as done?

One work order changed two repositories. The system marked it complete after only one branch merged. The next agent could have started with half an interface.

After the second change went in by hand, I changed the completion check. It now looks up every branch the agent edited and checks that its final commit is present in the target repository. If a branch is missing, dependent work waits.

<details>
<summary>Why the dashboard went blank</summary>
<p>By late July I had 2.2 million alerts. Repeated alerts had grown one dashboard snapshot to 1.2 GB. I grouped duplicates, kept a count for each and sent the browser just the most recent 2,000 rows. The snapshot shrank to 10.5 MB and the browser received 3.5 MB. I kept the full history in the ledger.</p>
<p>The screen worked again. Building the snapshot still took about four minutes because the collector was reading all that history.</p>
</details>

## Skills I taught myself

I learned to measure the trip from assignment to merge. An agent could finish writing code in minutes and spend much longer waiting for a dependency, review or retry. I put each phase on the same timeline.

## Result

By August 8 the system had merged **465 work orders** into development. Those included the migration and work on the scheduler itself.

<figure class="measure" id="work-orders">
<div class="measure-title">Where the 743 work orders stood on August 8</div>
<div class="meter-row"><span>Merged</span><span class="meter"><i style="width:62.58%"></i></span><b>465</b></div>
<div class="meter-row"><span>Pending</span><span class="meter"><i style="width:36.07%"></i></span><b>268</b></div>
<div class="meter-row"><span>Dropped</span><span class="meter"><i style="width:1.35%"></i></span><b>10</b></div>
<figcaption>One work order could take several pull requests. I counted it once after all of them reached development. I kept the decision to deploy separate.</figcaption>
</figure>

I compared the trips from dispatch to merge on either side of a July 15 restart. Four orders crossed the restart, so I left them out of the timing comparison.

<figure id="throughput">
<a href="/static/img/loop-harness-throughput.png"><img src="/static/img/loop-harness-throughput.png" alt="The August dashboard compares time from dispatch to merge for the earlier and later groups of work orders."></a>
<figcaption>The median stayed close to two hours. The slowest tenth started at about 70 hours in the earlier group and 12 hours in the later one. Only 37 orders started and finished after the cutoff, compared with 424 before it. The work changed too, so I can’t isolate what caused that difference.</figcaption>
</figure>

The part I kept coming back to was harder to measure. An agent could deliver exactly what I’d written down and still make the wrong decision about the architecture. That’s what led me to [build Telos](/work/telos/).
