+++
title = "Teaching myself inference engineering"
headline = "When did the answer actually start?"
period = "October to November 2026"
status = "Guided exercise"
focus = "Time to first text"
stack = ["TensorRT-LLM", "Python"]
summary = "I sent the same prompt twice to a model with room to serve one request at a time. The second got its HTTP headers first by elapsed time and waited far longer for text."
repo_label = "Practice repository"
repo_url = "https://github.com/mike-reese/inference-engineering-practice"
order = 1
+++

I was trying to make [coding agents use their time better](/work/experiment-harness/). I could see how many tokens an agent used. I wanted to understand what actually happened between my computer asking for the next token and getting it back.

After reading Philip Kiely’s [Inference Engineering](https://www.baseten.co/inference-engineering/book/), I gave my tutor the book and asked it to compare each chapter with [the machine learning course I’d designed](/self-study/ai-ml-fundamentals/#curriculum). I built a second course around what I was missing, from serving a request on one machine to scheduling work across machines.

<h2 id="command-center">What was happening during that pause?</h2>

Move the cursor through the execution timeline. Pick a layer and drill into the kernel. I wanted to be able to ask which operation was running, which part of the model requested it and what the device was doing while I waited. In Compare, switch between the two runs at the same point in the request.

The viewer uses sample data. The timings further down this page come from my recorded experiments.

<h2 id="visual">What gets bigger with each new token?</h2>

I wanted something like Georgia Tech’s Transformer Explainer where I could see an operation and then change the inputs myself. I asked for four layers, four starting tokens and two steps of generation. Only the new rows in the key and value cache should light up. I wanted to write the cells myself.

<figure id="kv-steps" class="cache-lesson">
<div class="measure-title">Which rows did the model just add?</div>
<div id="kv-buttons" role="group" aria-label="Generation step"><button type="button" data-step="0" aria-pressed="true">4 input tokens</button><button type="button" data-step="1" aria-pressed="false">Decode 1</button><button type="button" data-step="2" aria-pressed="false">Decode 2</button></div>
<div id="kv-grid"></div>
<figcaption id="kv-output" aria-live="polite">The four-layer example used 512 bytes for four tokens, 640 for five and 768 for six. The same three snapshots on Qwen used 96, 120 and 144 KiB.</figcaption>
</figure>

Then I wanted to know whether the picture agreed with what a model actually stored. We checked all 48 key and value tensors in a 24-layer Qwen2.5-0.5B-Instruct run on the CPU. Each additional position added 24 KiB across the layers.

For the [exercises I ran on my GPU](https://github.com/mike-reese/inference-engineering-practice), I wanted measurements on both sides of the connection so I could compare the server’s numbers with what I saw as a user.

<h2 id="cache">Where did the other 18 tokens go?</h2>

In one exercise I sent 35 input tokens. The server’s counter went up by 17. I [checked the token IDs](https://github.com/mike-reese/inference-engineering-practice/blob/9b80e616cfeb6a9e679f7b5f45ecf3a657898931/reps/I01C-L1_streamed_completion/results/record.json#L1397-L1404). The first 18 matched a prefix already in the cache. I wanted both numbers on my dashboard. One told me how much text the user had submitted. The other told me how much new work the model had to do.

<h2 id="latency">Two requests, one slot</h2>

I ran Qwen3-8B-FP8 on an RTX 5060 Ti and set TensorRT-LLM to serve one request at a time. As soon as the first request started producing text, I sent the same prompt again.

If I’d stopped each timer when the HTTP headers came back, I would’ve told you the second request was faster. It got its headers in about 3 milliseconds. I was still waiting for the first piece of text almost 3 seconds later.

<figure class="measure" id="first-text">
<div class="measure-title">Time to first text</div>
<div class="meter-row"><span>First request</span><span class="meter"><i style="width:1.547%"></i></span><b>45 ms</b></div>
<div class="meter-row"><span>Second request</span><span class="meter"><i style="width:100%"></i></span><b>2,911 ms</b></div>
<figcaption>One recorded pair. Both requests used the same prompt. Each timer starts when the client sends that request.</figcaption>
</figure>

<p><a class="button" href="/demos/inference/">Compare the three timers →</a></p>

## What I could measure

The client recorded when it sent each request, got the headers and saw the first text. I could subtract those timestamps directly. The server also recorded the total time spent in the queue. I couldn’t reliably assign that total to an individual request, so I kept it separate.

I repeated the exercise with tracing on so I could see how many requests the engine scheduled at once. You can compare the [two runs in the notebook notes](https://github.com/mike-reese/inference-engineering-practice/blob/9b80e616cfeb6a9e679f7b5f45ecf3a657898931/reps/I02C-L1_one_slot_queue/README.md?plain=1#L108-L151). One pair is enough to see why the clocks disagree. I wouldn’t use it to estimate a typical wait.

<h2 id="failure">What did a successful request look like?</h2>

I also tried interrupting a server while it was answering. The client had already received HTTP 200 and some text. It never got the end of the reply. The [monitoring exercise](https://github.com/mike-reese/inference-engineering-practice/blob/a92aeb57b72381835edeca31d5fc12d85207cfe9/reps/I01-L2_chat_service_under_load/README.md?plain=1#L90-L102) made me want to measure completed answers separately from successful connections.

## How I learned it

I pair-programmed the client and the trigger for the second request with an AI tutor. Coding agents helped with the collector, replay and checks. The part I get a kick out of is being able to run the same trace back and follow one interaction at a time.

[See the client, the setup and the saved readings](https://github.com/mike-reese/inference-engineering-practice/tree/9b80e616cfeb6a9e679f7b5f45ecf3a657898931/reps/I02C-L1_one_slot_queue).
