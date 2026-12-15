+++
title = "Experiment harness for algebraic context"
headline = "Could a coding agent check a design once and reuse the reasoning?"
org = "Telos"
period = "September 2026"
role = "Independent research"
stack = ["Python","Docker","SQLite","Codex CLI","Z3"]
summary = "I built a harness to compare algebraic specifications with prose and no supplied design. Only one of 51 paired build stages reached the quality gain I’d predicted."
order = 6
tags = ["Evals","Python","Containers"]
+++

## Problem

With [Telos](/work/telos/) I could put an earlier decision in front of an agent whenever it needed it. Every new agent still had to read that decision and reason through what it meant for the code.

I wondered how much of that work I could do once. If I wrote down the relationships in the design as equations, could an agent check them with a solver and spend the rest of its time on the parts of the problem it hadn’t seen before?

## First principles

Take the question of whether two checks are the same. Does the order of their inputs matter? If it doesn’t, I can state that in English. I can also write a rule stating that swapping the inputs preserves the answer. Now a solver can look for a case where the rule breaks.

That was the appeal of **algebraic context**. My prediction was that I’d get better code out of the agent in less time and with fewer tokens. Writing and checking a proof costs something too. I wanted to know whether I’d get that time back.

<p><a class="button" href="/demos/algebra/">Try an algebraic design rule <span aria-hidden="true">→</span></a></p>

## Approach

<h3 id="harness">Holding the assignment fixed</h3>

I built an [experiment harness in Python](https://github.com/mike-reese/telos-experiment-harness) to run Codex CLI in separate Docker containers. Each comparison used the same model and task. I changed the design information the agent started with.

I compared code without a supplied design, English design documents and algebraic specifications. In four conditions I also gave the agent proofs and the Z3 solver. I tested both building software over several stages and answering questions about software that already existed.

[![The experiment harness creates a separate workspace for each version of the assignment.](/static/img/harness-arms.png)](/static/img/harness-arms.png)

I recorded the tool calls, tokens, elapsed time and test results. A separate model graded a read-only copy of each submission against a fixed rubric. I kept the work and the judge’s reasoning together so I could investigate a grade.

<h3 id="grader">A bad grade that turned out to be my fault</h3>

One agent explained what made two checks identical. It cited a file the judge said didn’t exist. I opened the agent’s workspace and found the file exactly where the agent said it was. I’d stripped the design directory out of the judge’s copy.

<div class="comparison">
<div><span>Agent’s workspace</span><code>docs/design/substrates/checks/CHARTER.md</code></div>
<div><span>Grader’s first copy</span><code>docs/design/</code> was missing.</div>
</div>

I kept the design files in the judge’s copy, added a regression test and [marked both affected runs as excluded](https://github.com/mike-reese/site/blob/dec2534c15e2dea8419bd3f043f35481259245b5/data/experiments/G001.json#L11768-L11787). I reran both assignments. The judge could now verify the citation. It also had fresh answers to grade, so that rerun couldn’t isolate the effect of fixing the grader.

[![The experiment viewer shows the agent’s work next to the judge’s assessment for each condition.](/static/img/harness-e022-totals.jpg)](/static/img/harness-e022-totals.jpg)

## Skills I taught myself

I learned to write a prediction I couldn’t talk myself out of afterward. On the build tasks, the design had to improve the judge’s score by at least 0.10 on a zero-to-one scale at every scored stage.

On the reading task I’d originally allowed a drop of 0.10 if the agent saved time and tokens. After I saw the runs I also tried requiring a gain of 0.10. You can [switch between the two rules](/demos/eval-lab/) and see what changed.

## Result

<h3 id="build-results">One stage out of 51 cleared the bar</h3>

I kept 14 runs across six conditions. Five tested builds. One tested whether agents could find and explain information in the code. The chart below covers the build stages that had a score for both the algebraic version and its control.

<figure class="measure" id="stage-chart">
<div class="measure-title">Stages with a quality gain of at least 0.10</div>
<div class="buildrow"><a href="/experiments/e009-e010/#results">One instruction</a><span class="buildbar" aria-hidden="true"><span></span><span></span></span><span class="buildnum">0 of 2</span></div>
<div class="buildrow"><a href="/experiments/e015-e017/#results">Five instructions</a><span class="buildbar" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span><span class="buildnum">0 of 8</span></div>
<div class="buildrow"><a href="/experiments/e018-e025/#results">Five with Z3</a><span class="buildbar" aria-hidden="true"><span></span><span></span><span></span><span class="reached"></span><span></span><span></span><span></span><span></span></span><span class="buildnum">1 of 8</span></div>
<div class="buildrow"><a href="/experiments/e020-e026/#results">Seven goals with Z3</a><span class="buildbar" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span><span class="buildnum">0 of 18</span></div>
<div class="buildrow"><a href="/experiments/e024/#results">Existing code with Z3</a><span class="buildbar" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></span><span class="buildnum">0 of 15</span></div>
<figcaption>Each square represents one scored comparison to the same task without a supplied design. The single filled square gained 0.11. Stages in a build share code, so these are related observations. Select a row label for the full comparison.</figcaption>
</figure>

The agents sometimes used fewer tokens. **No build sustained the quality improvement I’d predicted.** On the reading task the algebraic version stayed within the original accuracy allowance on nine of ten questions. It missed the time requirement under either rule.

I’d have been happy to find a way to take that work off every future agent’s plate. On the application I tested, I couldn’t justify making a proof part of every assignment.

[See the six experiments and every comparison](/experiments/g001/#results) or [open the published run data](/data/experiments/G001.json).
