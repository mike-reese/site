+++
title = "Gas City on AWS"
headline = "Running a dozen crews of coding agents"
org = "Matchpoint Intelligence"
period = "2026"
role = "Founder"
stack = ["Amazon EKS","Karpenter","Dolt","Go"]
summary = "I used Gas City to coordinate agents working on different parts of Matchpoint. I contributed two fixes and a set of regression tests, all merged upstream."
order = 4
tags = ["AWS","Containers"]
+++

## Problem

I needed to maintain the system that [matched equipment to attachments](/work/compatibility-engine/), the dealer portal and the tools that kept the catalog up to date. A problem in one could show up in another.

I used [Gas City](https://github.com/gastownhall/gascity), an open source tool for coordinating coding agents. I ran about a dozen crews on AWS. Each had its own repositories and work queue. The crew that maintained the vehicle data could investigate a failed catalog update while another kept working on the portal.

## First principles

If a job failed because of a change upstream, I wanted it routed to the crew that could fix it. And once an agent picked it up, I wanted the job to stay assigned until the agent finished or stopped.

<p><a class="button" href="/demos/agent-queue/#gas-city">Check who owns a job <span aria-hidden="true">→</span></a></p>

## Approach

I put the crews on Kubernetes with Amazon EKS. Karpenter added and removed machines as the workload changed. EventBridge could route a failed job to the right crew. Beads kept the assignment history in Dolt.

Operating that system gave me a chance to contribute to the tools I was using.

- **Duplicate work.** A cleanup script could release a job that was still in progress. I [fixed the active session check](https://github.com/gastownhall/gascity/pull/2712) and added Go tests to make sure abandoned jobs still went back in the queue.
- **Database failures.** Long SQL statements pushed the actual error out of the logs. I [changed what the logger kept](https://github.com/gastownhall/gascity/pull/2668) so I could see why the call failed.
- **Closed work coming back.** An older export could overwrite newer records. I [documented the sequence](https://github.com/gastownhall/gascity/pull/2215#issuecomment-4464197181) and [added regression tests](https://github.com/gastownhall/gascity/pull/2215#pullrequestreview-4943767484). The Beads project fixed the underlying bug.

## Skills I taught myself

I learned to turn a problem I’d observed in a live cluster into a small test a maintainer could run without access to my setup.

## Result

Gas City merged both fixes and the regression tests. Each contribution started with a problem that got in the way of doing my own work.
