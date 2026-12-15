+++
title = "Telos and the context behind a decision"
headline = "Can we give agents an epistemic understanding of our work?"
org = "Telos"
period = "Since August 2026"
role = "Independent research"
stack = ["Rust","Python","Dolt","MCP","Docker","FastAPI","Cytoscape.js","Claude Code","Codex"]
summary = "At Attachments King I wanted to build on Shopify. At Matchpoint I needed to get off of it. I wanted an agent to work out why the right decision had changed."
order = 5
tags = ["Rust","Python","MCP","Hooks","Evals","Graph data"]
+++

## Problem

The longer you work with somebody, the less you have to tell them. At some point you can say “fix this bug” and go back to whatever you were doing. You’re counting on them to remember a whole lot of things you didn’t say.

I was [refactoring Matchpoint across about 20 repositories](/work/loop-harness/). A coding agent would do exactly what I’d asked for and break a design pattern the rest of the system depended on. I’d explain why we did it that way, fix it, give the next agent a work order and have the same conversation all over again.

I was getting drift, bloat, sprawl and regressions at the speed I could spin up new agents. If I had to keep the reasons for every design decision in my head, I’d just made myself the bottleneck.

I wanted that understanding to compound. Could an agent work out **what we knew, why we believed it and whether it still applied** to the decision in front of it? That’s what I mean by epistemic understanding.

<div class="actions"><a class="button" href="/demos/ontology/">Teach Telos a new rule →</a><a class="button secondary" href="/demos/telos/">Make a release decision</a></div>

## First principles

**What I know and what’s true right now are two different things.** At Attachments King I knew that every online order came through Shopify. A lot of our code depended on that. When I started selling the software to dealers, the reasoning behind that code was still worth knowing. The assumption had expired.

**What counts as good depends on the objective.** Building the first version directly into Shopify got the answer in front of my buyers. Solving the same problem that way at Matchpoint would have tied a dealer’s business to my choice of storefront.

**More experience should let me give less instruction.** I wanted to tell an agent the outcome I was after and trust it to work out how to get there. Which part of the project’s history, present state or direction would actually change its next decision? That was the context I wanted to give it.

<h3 id="purpose">What’s the best next move?</h3>

My hypothesis was that in a bounded system, if I could describe its current state, its constraints and the outcome I wanted precisely enough, there’d be a best next decision. **Could I build a system that would figure out what to do next, try several ways of doing it and measure which one moved us furthest toward the goal?**

I kept coming back to *The Goal* by Eliyahu Goldratt. Speeding up a machine upstream of a bottleneck can leave you with a bigger pile of unfinished work. I could make a coding agent faster and end up with the same number of improvements in customers’ hands.

And who defines “improvement”? Imagine pitching an album of songs about how bad a drink tastes to Liquid Death and Coca-Cola. Even if both companies want to sell more drinks, you’d better know which meeting you’re walking into.

## Approach

<h3 id="context-layer">Giving a coding agent perspective</h3>

For the first prototype I built an installable Python package around five versioned Dolt databases. I kept the knowledge graph, sessions, telemetry, work and current state separate. I could pin a Git revision and the database revisions together and give an agent its own copy in Docker.

I connected each decision to the evidence behind it and to the parts of the system it affected. Hooks in Claude Code and Codex brought that context into the session. I added [tools the agent could call](https://github.com/mike-reese/telos-system-core/blob/b110c66f8536a9d62d4d443fd31f07a0bac85d9e/src/steps/context.rs#L214-L252) as it worked, because the first time you see a particular constraint might be halfway through a task.

I built the Observer so I could see which records agents actually used. Session by session I could trace a prompt through the calls the agent made to the result I got. Those traces also gave me examples I could eventually use for fine-tuning.

[![My Telos Observer shows which records in the knowledge graph agents read and how often.](/static/img/telos-observer.jpg)](/static/img/telos-observer.jpg)

<details>
<summary>How I checked whether an agent actually used Telos</summary>
<p>I asked an agent what to improve in Telos. It read the repository and never consulted the context layer. The isolated workspace was missing the settings that ran my hooks.</p>
<p>I installed the hooks at startup, checked that the instructions arrived before the first action and <a href="https://github.com/mike-reese/telos-system-core/blob/b110c66f8536a9d62d4d443fd31f07a0bac85d9e/src/telemetry.rs#L160-L182">logged the reads</a>. On the same question, the share of reads through Telos went from zero of three to five of seven. That told me the information got through. I still hadn’t graded either answer.</p>
</details>

<h3 id="ontology">Could Telos keep its own knowledge up to date?</h3>

I started using Telos to build Telos. For instance, I put a repair to its installer through its own work queue. An agent changed how the hooks found the installed program. I switched over after review and 95 passing tests.

The harder problem was changing the kinds of things Telos could know about, its ontology. If I added a new requirement to the definition of a decision, what happened to all the decisions we’d already recorded?

The second prototype had a Rust and Python application layer. It captured the context delivered with a prompt and moved much of the work from hooks to MCP tools. An agent could discover a type, read the rules for using it and propose a new record. The owner of the type set the rules the proposal had to satisfy.

[![How one node carries a description, instructions for using it, a governing schema and a record of the reads that informed each change.](/static/img/telos-ontology.png)](/static/img/telos-ontology.png)

<h3 id="checks">I checked three different things</h3>

1. **Context.** Did I give the agent the right instructions and the current version of the rules?
2. **Action.** Could I see it read those rules before it submitted its change?
3. **Effect.** Was the thing it proposed valid under the rules that actually governed it?

I wanted changes to go through human review on their own branch. I could then compare the result to a reference, promote the difference and check the merge without rewriting the history of the original attempt.

[![An operation goes through checks, human validation, a reference comparison, promotion and a final merge check on its own branch.](/static/img/telos-operation.png)](/static/img/telos-operation.png)

<h3 id="replay">What if I gave the agent the wrong instructions?</h3>

I borrowed an idea from studying how neural networks learn. Trace the error back to the part that introduced it, change it there and run the affected work forward again. In Telos I could follow the dependencies between decisions and try the correction on a separate branch.

[![The second prototype traces an incomplete definition to the operation that produced it, then replays the affected work on a branch.](/static/img/telos-parity.png)](/static/img/telos-parity.png)

I’d told an agent to add an index with nothing in it. Then I wanted it to index the very rule that defined it. The next proposal passed Context and Action. Effect caught a missing type and an edge Telos couldn’t validate. A separate comparison with my reference showed that future definitions could leave out their purpose. I’d built a system to preserve the reason for doing something and nearly taught it to forget.

In the actual replay the agent gave the right relationship a different identifier than my evaluator expected. The replay stopped. You can try a repair on a copy below and see how changing just one requirement changes the next agent’s choice.

<p><a class="button" href="/demos/ontology/">Replay the failed proposal →</a></p>

<h3 id="experiments">How I’d choose an implementation</h3>

I wanted to give several agents the same starting point, let them try different approaches in parallel and compare the result against the constraint. My prior confidence in an idea could help me decide which experiments to run. What earned a place in the system would be the measured improvement. I wanted to discard the losing implementations and keep what we learned.

For the third design, in Rust, I started with a different question. What if Telos derived the current state from the records and their dependencies before an agent acted? I started testing pieces of that idea in the [experiment harness](/work/experiment-harness/) before committing to another build.

## Skills I taught myself

<h3 id="feedback">Where should a correction apply?</h3>

I realized I was making decisions about Telos without understanding enough of the architecture underneath it. I needed to learn machine learning from the ground up. I designed [my own course](/self-study/ai-ml-fundamentals/#curriculum) around those decisions.

One thing I read was a [2024 paper on learning from verbal feedback](https://proceedings.mlr.press/v235/stephan24a.html) by [Hone cofounder](https://hone.com/careers/) Moritz Stephan and his coauthors. I got interested in the other half of correcting a model. What should it keep doing exactly as before?

I wanted to hold the model fixed and change the context. To understand the difference, I went back to [a neural network with five words and 30 weights](/self-study/ai-ml-fundamentals/#first-step). I took the same approach when I started studying [inference engineering](/self-study/inference-engineering-fundamentals/).

## Result

<h3 id="release-test">Knowing which rule applies is only the first test</h3>

I gave Telos the same passing test report twice in a simulation. In one case the test service had lost the authority to certify staging builds. In the other it had lost that authority only for production. The report covered staging.

The rules rejected the report in the first case and accepted it in the second. The local language model recommended deployment both times.

That gave me three questions I could test independently. Did I give the agent the right evidence? Did it make the right decision? What happened when it acted on that decision?

<details>
<summary>What happened across all 15 simulated releases?</summary>
<p>The context passed its checks 12 times. Six proposed actions were correct. The simulator blocked nine proposals and one allowed execution failed by design. Five tasks succeeded. No real builds shipped in the exercise.</p>
<p>In a separate test a logistic classifier picked the three required records from 22 possibilities on all 48 synthetic tasks. A retrieval score alone would have missed the problem with the release decisions.</p>
</details>

I published the [Rust core](https://github.com/mike-reese/telos-system-core) and built an [experiment harness](/work/experiment-harness/) to test a narrower question. Would a coding agent do better work if it could check the design mathematically?
