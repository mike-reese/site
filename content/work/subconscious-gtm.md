+++
title = "The Subconscious GTM Command Center"
headline = "How I built and ran go-to-market at Subconscious in five weeks"
org = "Subconscious"
period = "Nov 10 to Dec 14, 2026"
role = "GTM Engineer, contract"
stack = ["Rust","SQLite","TypeScript","Preact","Three.js","llama.cpp"]
summary = "I designed the strategy, built our first sales funnel and wrote the software to run it. The weekly review showed me where buyers were getting stuck. Agents helped me do 2.48 times as much outreach per tracked hour."
order = 7
tags = ["Rust","Frontend","Skills","Evals"]
+++

## Problem

My job at [Subconscious](https://subconscious.dev) was to get developers to become paying customers. I designed the go-to-market strategy for our two-person team around a flywheel.

We sold inference by the token. A developer could run a coding agent on our API all night. For us to earn their business, they had to be able to look at the work in the morning and decide it was worth the bill.

<figure id="flywheel">
<a href="/static/img/subconscious-w49-p2.png"><img width="2200" height="1238" src="/static/img/subconscious-w49-p2.png" alt="The Subconscious flywheel runs from proof to informed buyers, to calls and product usage, to objections and results, then back to proof. Lower acquisition costs could fund wider reach."></a>
<figcaption>From my week 49 business review. A question from a sales call becomes a test another developer can run. What happens on their workload gives us something new to show the next team. <a href="/static/img/subconscious-w49-p2.png">Open the original flywheel</a>.</figcaption>
</figure>

If an engineer asked whether their agent would still remember the first instruction in the morning, I wanted the next person with that question to find the answer before we ever spoke. I made a rule for myself. If two companies raised the same objection in a week, answering it went to the top of my publishing list. I could use the answer in a post, in a sales email and on the next call.

On two discovery calls in early December, engineers brought up the same problem. Their agents lost track of instructions on long tasks. On December 9 I [shared a graph](https://x.com/MikeReeseX/status/2130828734022537453) that followed a single instruction through a long run. The third time the system summarized the conversation, the instruction disappeared. About 15 turns later the agent broke it.

<p><a class="button" href="/demos/command-center/">Try the Command Center <span aria-hidden="true">→</span></a></p>

In this small version, follow one developer from a reply on LinkedIn to a paid invoice. The accounts, tasks and outcomes are simulated.

## First principles

I built the strategy around the Theory of Constraints in Eliyahu Goldratt’s <em>The Goal</em>. I had to make one adjustment. You can schedule a machine to make a part. You can’t schedule a prospect to reply.

I built our first sales funnel to find out where we were losing buyers. We had hundreds of companies we’d reached out to and hardly any conversations. I decided to change who I was reaching out to and what I was offering them.

That left me with a problem of my own. Every hour I spent getting a list ready was an hour I couldn’t spend learning why somebody would switch to us. I kept the conversations, the pitch and the choice of who to go after. I put agents to work preparing and checking the queue and wrote a service to handle the follow-ups.

<figure id="bottleneck">
<a href="/static/img/subconscious-w49-p11.png"><img width="2200" height="1238" src="/static/img/subconscious-w49-p11.png" alt="November 30 to December 6. Outbound Contacted is the highlighted bottleneck. Three of 374 advanced, or 0.8%. Conversation was two of 148, or 1.4%."></a>
<figcaption>Week 49, November 30 to December 6. Only <strong>3 of 374</strong> accounts in the Contacted pool moved into Conversation. <a href="/static/img/subconscious-w49-p11.png">Open the original chart</a>.</figcaption>
</figure>

<details id="denominator">
<summary>Why 374 accounts? Why skip the zero at Evaluating?</summary>
<p>At the end of the week, 370 accounts were still at Contacted. Three had moved forward and one had left the open pipeline. That’s the 374 on the chart. It includes accounts I’d contacted in earlier weeks. Dividing three by last week’s emails would give me a different number.</p>
<p>I looked for the lowest forward rate among stages from Contacted onward with at least ten accounts still open. That kept a tiny group from deciding our priorities. Evaluating had nine. The question marks mean I couldn’t see the data.</p>
</details>

<h3 id="pitch">What I changed in the email</h3>

I narrowed the pitch to a job an engineer could recognize. You start a coding agent at night. The next morning you find out how much you paid for a run that went off task halfway through.

I chose the audience and wrote the email. I offered to send the benchmark and give them credits to compare costs on one of their own workloads. We sent that first email to 151 people.

<h3 id="capacity">What needed my attention?</h3>

On Friday morning my dashboard told me we had 177 overdue items. I clicked the number. Nothing happened. I still had to go figure out which ones were mine and which customers were waiting on me.

I made that a priority one fix. By 5:20 that afternoon I could click the number, see the underlying tasks and filter by owner. I could also open the task for the fix itself and see what it had cost to build.

<details id="work-record">
<summary>Open the work record for that change</summary>
<table>
<caption>December 11 · Make the overdue count open the right list</caption>
<thead><tr><th>What I tracked</th><th>What the record showed</th></tr></thead>
<tbody>
<tr><td>Level of effort</td><td>Four hours estimated</td></tr>
<tr><td>Agent work</td><td>Five sessions, 85 minutes combined</td></tr>
<tr><td>Time those sessions spanned</td><td>73 minutes. Some ran together.</td></tr>
<tr><td>Tokens</td><td>1,636,875 in and 345,955 out. Cache reads counted separately.</td></tr>
<tr><td>Result</td><td>The map, the open task list and the report now agreed. I could filter the list by owner.</td></tr>
</tbody>
</table>
<p>I logged the task at 12:27 p.m. and closed it at 5:20 p.m. after checking the change. Adding up the minutes agents spent working wouldn’t tell me how long I waited or how much time I spent on it.</p>
</details>

Every task had an owner, a priority and an estimate. I had been allowing 15 minutes to send somebody a piece of technical evidence. I changed that to five. In the last 15 minutes of Monday’s plan I could now fit two of those follow-ups and a third message asking about a next step.

<h3 id="agent-capacity">What could the agents take on?</h3>

I tracked the work each agent finished against a task, down to the change in the code. I also tracked input and output tokens by session and checked the five-hour and weekly limits on each account. On Sunday I was almost out of my weekly Codex allowance. I moved new work to Antigravity, then handed off the remaining tests and fixes.

I found I’d created a bottleneck myself. I’d only allowed one project to be in development at a time. That left the agents building our publishing tools waiting for the ones building our follow-up scheduler. I kept follow-up first in the queue and let independent projects run in parallel.

<figure id="attention" class="measure">
<div class="measure-title">Where my time went, December 7 to 13</div>
<div class="meter-row"><span>Directing agents</span><span class="meter"><i style="width:69.06%"></i></span><b>39.89 h</b></div>
<div class="meter-row"><span>Other focused work</span><span class="meter"><i style="width:27.04%"></i></span><b>15.62 h</b></div>
<div class="meter-row"><span>Meetings</span><span class="meter"><i style="width:3.90%"></i></span><b>2.25 h</b></div>
<figcaption>I counted overlapping activity once on my own clock. Of the 57.76 hours I tracked, about 40 went into directing agents. I could check what I got for that time. Of the 18 changes we finished that week on outbound email and buyer follow-up, 16 had agent work attached. All 18 had a result I could open.</figcaption>
</figure>

[Explore the operating map](/demos/command-center/#map) · [Assign a task](/demos/command-center/#tasks) · [Change the workload plan](/demos/command-center/#workload)

<h3 id="mailbox">How many new people could I afford to contact?</h3>

I had one mailbox with a daily budget of 125 emails. I’d been adding 60 prospects a day to a four-email sequence. If everybody needed all four, I was committing us to 240 sends a day once the groups overlapped.

I made the software check the follow-ups we already owed before taking on more work. On Thursday it paused new enrollments. On Friday it let 31 people in. At four emails each that’s 124 slots a day.

<p><a class="button" href="/demos/flywheel/">Try planning the week <span aria-hidden="true">→</span></a></p>

## Approach

<h3 id="database">Why I built my own CRM</h3>

Notion wasn’t designed to be a CRM. When I joined, the team’s Notion database was out of date. They had no go-to-market strategy and no way to tell who’d contacted whom or when. There was no onboarding. All I got was a Gmail account. I didn’t have access to the company’s GitHub or website to set up analytics, so I started with my own activity.

If I email somebody three times I’ve made three attempts to reach one person. If they reply on LinkedIn I want to see which email came before it. I’d also like to stop the fourth email.

When somebody emailed me, I could now answer the first question I had about that account. What had we already promised them?

I needed to join accounts, people, messages and stage changes in one query. [Notion’s page history](https://www.notion.com/help/duplicate-delete-and-restore-content) didn’t give me a queryable log of every change to a field. I kept the first status I could verify as a starting point and recorded each change from there.

<details>
<summary>What I could do within Notion’s API limits</summary>
<p>I designed the sync around a budget of three requests per second. <a href="https://developers.notion.com/reference/request-limits">The budget depends on the plan</a>, and a single <a href="https://developers.notion.com/reference/query-a-data-source">data source query</a> stops after 10,000 results. Keeping changes in sync was manageable. Repeatedly pulling that history over the network to answer a question on the dashboard made little sense.</p>
<p>I kept a local copy, mapped my edits to the fields the team already used and separated calculating the changes from sending them.</p>
</details>

I benchmarked SQLite, PostgreSQL and DuckDB on **a million simulated interactions**. The query I cared about was the last 50 interactions for one account, with the sales stage at the time of each one.

<figure class="measure" id="query-time">
<div class="measure-title">Time to read an account’s history</div>
<div class="meter-row"><span>SQLite</span><span class="meter"><i style="width:33.85%"></i></span><b>0.152 ms</b></div>
<div class="meter-row"><span>PostgreSQL 18</span><span class="meter"><i style="width:100%"></i></span><b>0.449 ms</b></div>
<figcaption>95th percentile of 200 warm queries per database. Up to 50 events per account, excluding message bodies. Both beat my five-millisecond target.</figcaption>
</figure>

Both were plenty fast for what I needed. I was the only one running the app. With SQLite the team’s history could live in one file on my computer. I had the first version working locally in Rust **within 48 hours**.

<details>
<summary>What happened when an import blocked an edit?</summary>
<p>In a stress test, my edit waited five seconds on a background import and timed out. I switched to one writer, turned on write-ahead logging and put my edits ahead of agent work and bulk imports in the queue. The final run had no timeouts.</p>
<p>DuckDB was much faster at counting the entire history by stage. At our actual size I could rebuild the reports in another SQLite file and swap it in when it was ready. That saved me a second database engine and an extension download.</p>
</details>

<h3 id="funnel">Two ways into the same funnel</h3>

I built connectors for Gmail and Google Meet so I could see the email that led to a call and read the transcript of the recording on the same account. I used both to qualify leads. If a developer said on the call that their coding agent lost track of instructions overnight, my local model could revisit the decision with that evidence.

When I started setting up shared Slack channels with prospects, I built a Slack Connect integration. That kept the conversation on the account even after it moved out of my inbox.

I manually imported my LinkedIn and X posts each week. I linked each person’s activity across channels and counted them once in the overall reach number. I built the interface with TypeScript, Preact and Three.js. I called it the GTM Command Center.

<figure id="crm">
<a href="/static/img/subconscious-gtm-cc-crm-funnel.png"><img src="/static/img/subconscious-gtm-cc-crm-funnel.png" width="2000" height="1125" alt="The Command Center shows two paths for incoming requests and outgoing messages that meet at Conversation."></a>
<figcaption>The CRM with demo data. People who contacted us entered at the top. People I contacted entered at the bottom. Once we were talking, the rest of the process was the same. I ran the app locally and shared the reports with the team.</figcaption>
</figure>

[Open the funnel](/demos/command-center/#crm) · [Assign an agent](/demos/command-center/#jobs) · [Explore the numbers](/demos/command-center/#analytics) · [Run the weekly business review](/demos/command-center/#wbr)

<h3 id="weekly-review">What counted as a trial?</h3>

In one weekly report, two accounts appeared to have progressed beyond a trial. I went looking for evidence that we’d actually issued credits. An offer to send credits and a message confirming they’d arrived could look awfully similar. I gave the local model that distinction to check. I could verify what we’d said to the customer. I still couldn’t see product usage.

I used the weekly business review in <em>Working Backwards</em> and the distinction between exploration and explanation in <em>Storytelling with Data</em>. I wanted to investigate a question in the app, then put one measure on a chart for the team. I ordered the charts the way a buyer moved from first contact through a trial to a paying customer.

In the [sample workspace](/demos/command-center/), offer credits to a developer. Now confirm that the credits actually arrived. Open the weekly review after each step and see which one moved the account.

<h3 id="decision-model">Were we getting the right introductions?</h3>

Our go-to-market budget was $0. To decide who to ask for another introduction, I wanted to know what share of each partner’s introductions turned into qualified leads.

I ran **Kev-4B locally with llama.cpp**. I gave it specific decisions to make. Did this company match our target list? Did its developers have trouble with quality on long tasks or the cost of tokens? Would they consider an open model? I had it look again when a discovery call gave us better evidence.

Rejecting a good prospect bothered me a lot more than reviewing a questionable one. For product fit I set a score threshold of 0.55 to qualify a company and 0.80 to rule one out. I left uncertain calls open for review and kept them out of the comparison until we’d made a decision.

<h3 id="validation">How I tested the 15 decisions</h3>

I took what I’d learned in [my machine learning exercises](/self-study/ai-ml-fundamentals/#bootstrap) and built a gold evaluation set for each kind of decision. I used synthetic examples labeled against the criteria for that task. I separated training, validation and test cases, checked for overlap, tuned thresholds on validation data and pinned the rules before scoring the test split.

I kept a confusion matrix for each decision type. I used accuracy, precision, recall and F1 on the cases the system decided. I counted deferrals separately. Here’s why.

<figure id="matrix" class="measure">
<div class="measure-title">Does the company match our target list?</div>
<table class="matrix"><thead><tr><th scope="col">Expected</th><th scope="col">Yes</th><th scope="col">No</th><th scope="col">Review</th></tr></thead><tbody><tr><th scope="row">Yes</th><td class="right">11</td><td>0</td><td>1</td></tr><tr><th scope="row">No</th><td>1</td><td class="right">9</td><td>2</td></tr></tbody></table>
<figcaption>24 labeled examples. Rows show the expected answer. Columns show what the system did. It made 21 decisions and sent three to review.</figcaption>
</figure>

It didn’t reject any of the 12 companies it should have kept. It still left one of them for me to catch. If I’d only looked at the 100% recall on decided cases, I would’ve missed that.

<details>
<summary>Read the scores and limits of the evaluation</summary>
<p>Of 21 decisions, 20 were correct. Accuracy was 95.2%, precision 91.7%, recall 100% and F1 95.7%. Automatic coverage was 21 of 24. The system accepted 11 of 12 positives without help. The remaining positive went to review. One company outside the target list got through.</p>
<p>The 15 suites covered 1,170 labeled examples across the three splits. I checked for duplicate IDs, matching inputs, shared groups and near duplicates. These were small synthetic tests. Some revised suites reused prior examples, and the labels were provisional. Production performance on real prospects is still an open question.</p>
<p>On 40 examples of email replies, the model got 32 right, deferred six and got two wrong. It mistook two neutral replies for requests to reconnect later. I required a future date in the message before pausing follow-ups.</p>
</details>

<p><a class="button" href="/demos/decisions/">Change the rule and see who gets missed <span aria-hidden="true">→</span></a></p>

<h3 id="studio">Using the same answer more than once</h3>

I built Marketing Studio so I could start with one piece of evidence and turn it into drafts for different channels. I wanted the claim, the source and the version I’d approved to stay together. If I edited an approved post I’d have to look at the new version before it went out.

<details id="publishing">
<summary>What I reviewed before publishing</summary>
<figure id="studio-review">
<a href="/static/img/subconscious-gtm-mkt-qa-review.png"><img src="/static/img/subconscious-gtm-mkt-qa-review.png" alt="The Marketing Studio review shows the selected revision, its approval status and changes to the draft."></a>
<figcaption>The review screen in my local app. I could check the exact copy for each channel.</figcaption>
</figure>
<figure id="posts">
<a href="/static/img/subconscious-gtm-wbr-content-distribution.png"><img src="/static/img/subconscious-gtm-wbr-content-distribution.png" alt="Published posts and threads rose from 15 to 23."></a>
<figcaption>Week 50 included 18 posts or threads on X and five posts on LinkedIn. I imported the records each week. I couldn’t see how many readers started using the API.</figcaption>
</figure>
</details>

I also wanted to be able to work backward from a question somebody asked in public. In Signals I could decide it was worth answering once, worth writing about for everyone who had that problem, or both. Try routing an item from Morning Review into Marketing. Then slice the sample recording, run the checks and change an approved draft.

[Review a signal](/demos/command-center/#signals) · [Slice a recording](/demos/command-center/#slice) · [Test a claim](/demos/studio/)

## Skills I taught myself

<h3 id="speed">Could I make the sync 100 times faster?</h3>

I was asking the database for one account at a time to work out what had changed in Notion. I took a snapshot in bulk and indexed the remaining lookups. Then I compared the proposed edits byte for byte.

<figure class="measure" id="sync-time">
<div class="measure-title">Time to calculate which records needed updating</div>
<div class="meter-row"><span>Per account</span><span class="meter"><i style="width:100%"></i></span><b>11.14 s</b></div>
<div class="meter-row"><span>In bulk</span><span class="meter"><i style="width:0.89%"></i></span><b>99.2 ms</b></div>
<figcaption>Five alternating comparisons on a local copy of the same data. Median planning time fell by a factor of 112. Both versions produced identical edits. Sending the edits over the network was a separate step.</figcaption>
</figure>

Gmail had a different bottleneck. Batching requests and reusing authorization cut a full sync of about 164 messages from 142 seconds to 12.2 seconds.

I was also waiting on repeated Rust builds whenever two coding agents finished at once. That led to [a local CI system and merge queue](/work/local-ci/).

## Result

<h3 id="operations">What I could do on my own</h3>

I gave agents the prep work, spot checks and end-of-day reports. I wrote a Rust service to space out sends and keep a record of each one. On December 11 it stopped partway through a batch of 69. When it restarted, it recognized the 58 it had sent and finished the last 11.

<figure class="measure" id="leverage">
<div class="measure-title">Outbound touches per tracked hour of my time</div>
<div class="meter-row"><span>Nov 30 to Dec 6</span><span class="meter"><i style="width:40.4%"></i></span><b>53.6</b></div>
<div class="meter-row"><span>Dec 7 to 13</span><span class="meter"><i style="width:100%"></i></span><b>132.6</b></div>
<figcaption>I went from 375 outbound touches in 7 hours to 484 in 3 hours and 39 minutes. That’s <strong>2.48 times as many per hour</strong>. These are my closed weekly records for outbound and sourcing. They count repeat messages and exclude time spent building the software and time agents ran on their own.</figcaption>
</figure>

<h3 id="outreach">Did we hit the two-person goal?</h3>

Our weekly review had a narrower question. How much of that work was going toward acquiring new customers? We’d planned for two people to make 400 acquisition attempts between us. I made **445 on my own** and reached **362 people**.

<figure id="attempts">
<a href="/static/img/subconscious-gtm-wbr-outbound-touches.png"><img src="/static/img/subconscious-gtm-wbr-outbound-touches.png" alt="The weekly review shows 445 acquisition attempts against 400 planned."></a>
<figcaption>From the actual weekly review. We counted 440 acquisition emails and five LinkedIn messages in the week ending December 13.</figcaption>
</figure>

<figure id="reach">
<a href="/static/img/subconscious-gtm-wbr-outbound-reach.png"><img src="/static/img/subconscious-gtm-wbr-outbound-reach.png" alt="The weekly reach chart counts 362 people."></a>
<figcaption>Unique people reached over the same week. If I contacted a person more than once, they still counted once here.</figcaption>
</figure>
