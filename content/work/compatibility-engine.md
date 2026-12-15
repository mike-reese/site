+++
title = "The Matchpoint compatibility engine"
headline = "How the compatibility engine works"
org = "Attachments King and Matchpoint"
period = "2024 to 2026"
role = "Founder"
stack = ["Python","Bedrock","Amazon Neptune","AWS Step Functions","MCP"]
summary = "I turned manufacturer specs into checks for the mount, power and lift capacity. Each match in the graph kept the measurements behind it."
order = 2
tags = ["AWS","Python","Graph data"]
+++

## Problem

At [Attachments King](/work/storefront-fitment-filter/) I could get off the phone with the make and model of a customer’s tractor and the exact model of grapple they wanted to buy and still have to call them back.

The tractor could come with different transmissions, hydraulic systems and attachment interfaces. Had the owner added a third function kit? That gives them another hydraulic control to open and close the grapple. And what mount was on the grapple?

The same thing happened on the other side of the counter. A manufacturer could sell one model of mulcher in several widths and weights, with different motors and mounting plates. You could order a version that worked on your tractor and another version of that same mulcher that didn’t.

That’s a many-to-many matching problem. Every option on either side can change the answer.

## First principles

What governed whether those two pieces of equipment worked together? The laws of physics. The two manufacturers didn’t have to know anything about one another for me to figure it out.

A different mounting plate won’t give a hydraulic pump more flow. A higher-flow pump won’t make the loader arms any stronger. I could answer those questions independently and reuse each answer everywhere the same parts showed up.

That’s why I built a graph. I put the measurements on the components. When a hydraulic circuit could supply the motor on a particular variant, I stored that relationship as an edge. I could reuse it for every machine with that circuit. If a hundred attachments used the same mounting plate, they could all share one connection between that plate and an interface.

I learned the equipment by selling it. It took 1,005 models to get to 4,586 configurations. We covered 30 years of tractors and loaders. On the other side we had 4,660 products from over 230 attachment manufacturers. Choices like a different motor or mount turned those products into 37,638 variants.

That left **172,607,868 possible pairs**. I split the problem into three calculations.

- **Connect.** Does the mount match?
- **Power.** For a hydraulic attachment, can the machine supply the required flow and pressure?
- **Lift.** Is the weight within the machine’s lifting capacity?

<h3 id="lookup">The last step was a lookup</h3>

Take the mulcher in the example. I needed a connection from the coupler to the mounting plate, one from the hydraulics to the motor and one from the loader arms to the attachment they’d have to lift. The final check asked if all three relationships already existed. It didn’t have to look up a single measurement.

A plain bucket doesn’t use a motor. I could leave the power check out and look for the mount and lift connections.

A tractor gave me another problem. You might be able to put the attachment on the loader arms in front or on the hitch in back. I couldn’t let it borrow the mount from the front and the lift capacity from the back. I had to check a complete setup at a time.

In OpenCypher, I used **EXISTS** for the required connections on each path and **UNION** to combine the complete matches from loaders, tractor loader arms and rear hitches. If any one path worked, I saved a direct compatibility edge from the configuration to the variant.

[Change a component in the graph](#fit-graph) and follow the result to the other side.

<figure id="graph-slice">
<a href="/static/img/compatibility-graph.png"><img src="/static/img/compatibility-graph.png" alt="A configuration connects to a hitch, loader arm and auxiliary hydraulics. The hitch connects to the mount, and both the hitch and loader can lift this variant."></a>
<figcaption>One small piece of the original graph. Start at the pink configuration. Follow its components out to the orange product variant. The direct edge between the two is the answer the customer sees.</figcaption>
</figure>

## Approach

I used a language model on Amazon Bedrock to read manufacturers’ spec sheets and return a value and a citation for each measurement. I wrote Python checks for the range and for the source text. I wanted to be able to go back to the page where the model got a number before I let that number decide what we sold somebody.

I standardized the data on both sides. The machine supplied a *configuration*. The attachment supplied a *variant you could actually order*. I wrote a rule for each pair of measurements I needed to compare.

<details>
<summary>How one set of loader arms turned into twelve configurations</summary>
<p>Take one loader arm, two choices for a kit, two leveling options, three base configurations and one interface. That’s 1 × 2 × 2 × 3 × 1, or twelve ways to configure that arm. I could assemble those options from their component records. A tractor could also come without the loader.</p>
<p><a href="/static/img/compat-vehicle-sets.png">Open the original configuration diagram</a> or <a href="/static/img/compat-journey.png">follow a spec sheet from ingestion to the store</a>.</p>
</details>

[![How fields on a machine connect to the requirements of an attachment. The graph keeps a separate reason for each match.](/static/img/compat-paired.png)](/static/img/compat-paired.png)

<h3 id="self-healing">What made it self-healing?</h3>

Say a manufacturer corrects the minimum flow on a motor. I can’t just recheck the machines I already had on the fit list. Lower that minimum and a machine I’d previously ruled out might be a match for the first time.

I had the same problem in the opposite direction if a machine’s hydraulic specification changed. So I made every change start on one side and run against the other.

- **Change a motor.** Recheck its power requirements against the machines. Remove the power relationships that no longer hold and add the ones that now do.
- **Change a hydraulic system.** Recheck its output against the attachment variants. Update every configuration using that system.
- **Keep the unaffected work.** Reuse the mount and lift results. Rebuild the final fit list from the new intersection.

When a dealer edited a product in Shopify, a webhook started that process. My software compared the old and new component records, recalculated the affected relationships and wrote the updated fit lists back to the store. The dealer could keep maintaining one catalog.

In the [sample graph](#fit-graph), add the high-flow circuit to the standard loader. The machine can now use seven power connections the graph already has for that circuit. Three of those attachments could already run on standard flow. You get four new fits.

<figure id="recomputation">
<a href="/static/img/compat-recompute.png"><img src="/static/img/compat-recompute.png" alt="A change triggers a comparison between the two versions. The planner sends batches of component checks to workers. A shared writer confirms both graphs agree before the workers compute final fit."></a>
<figcaption>The original design for recalculation. The first pass establishes which parts work together. The second pass uses those results to update what a customer can buy.</figcaption>
</figure>

## Skills I taught myself

I could have one set of workers check the power requirements of a new motor while another checked lift capacity against the weight of each variant. I kept the interface and mount mappings separately. I split the work into shards by component and calculation. I used AWS Step Functions, Lambda and SQS to run them in parallel.

Once I did that, the bottleneck was the number of calls I could make to Amazon Neptune. I was getting answers faster than I could load them.

I put a gateway in front of Neptune. A semaphore gave each kind of operation a limited number of slots. A worker took a slot, did the work and handed it back. Instead of starting a load for every little piece of work, I grouped the results into bulk loads.

<details>
<summary>How I kept the two graphs in sync</summary>
<p>I grouped up to 120 shards per phase, allowing up to ten seconds to collect a batch. A single writer loaded the component relationships into Neptune Database and Neptune Analytics. It checked that the two stores agreed before the second phase used those relationships to calculate final matches.</p>
<p>This mattered on a correction. New motor specs paired with yesterday’s power relationships would produce an answer that looked plausible and was wrong. I recorded the version each stage had finished before letting dependent work proceed. <a href="/static/img/compat-storage.png">See where each record lived.</a></p>
</details>

The system could run **up to 126 compatibility operations in parallel**. Rechecking one machine or attachment against the other side took under a minute on average.

You can [step through a small bulk load](#fg-build). Change how many workers the gateway lets through and watch which work has to wait.

## Result

My Amazon Neptune graph held **25 million nodes and 100 million edges**. Of those edges, **13.99 million** represented machine and attachment pairs that passed the applicable checks. Each match retained the margins behind it, like the extra 4.6 gallons per minute in the example above.

<figure class="measure" id="catalog">
<div class="measure-title">What the graph had to answer</div>
<div class="meter-row"><span>Possible pairs</span><span class="meter"><i style="width:100%"></i></span><b>172.61 M</b></div>
<div class="meter-row"><span>Matched pairs</span><span class="meter"><i style="width:8.105%"></i></span><b>13.99 M</b></div>
<figcaption>4,586 configurations × 37,638 variants. The matches met the modeled requirements. The graph also held 7.69 million power relationships and 70.13 million lift relationships shared across configurations.</figcaption>
</figure>

When a competitor asked to buy the technology outright, it occurred to me that the most valuable part of my business might be the one thing on my site that was free. The software generated no revenue of its own. I was using it to sell low-margin attachments.

I started Matchpoint Intelligence and sold it to companies I used to compete with. I built a REST API, a command line tool and an MCP server from one OpenAPI definition. For a dealer, that meant their counter staff, website and AI assistant could all give the same answer and explain why.
