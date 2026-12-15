+++
title = "Teaching myself machine learning for Telos"
headline = "What else changes when I correct a model?"
period = "September to October 2026"
status = "Self-study"
focus = "Retrieval and evaluation"
stack = ["Python","NumPy","scikit-learn","PyTorch"]
summary = "I started with a five-word model. A month later I was comparing classifiers on 24,648 claims and asking which examples were independent enough to count as separate evidence."
repo_label = "AI and ML practice"
repo_url = "https://github.com/mike-reese/ai-ml-fundamentals-practice"
order = 2
+++

I wanted [Telos](/work/telos/) to give a coding agent the information it needed to make a better decision. But how would I decide what belonged in the model, what to retrieve and what to put in the prompt if I couldn’t explain what happened to that information once it got there?

<h2 id="curriculum">I designed the course around decisions I had to make</h2>

I wanted to know how I’d pick the information an agent should get and how I’d tell if it made a better decision. I gave my tutors my Telos prototype, 15 records from its context store, my glossary, an earlier workbook on learning from feedback and the Jupyter notebooks I’d already worked through.

I had Claude draft a curriculum, then asked Codex to find the holes in it. By the end of September I had a sequence of 36 modules. I kept a separate prompt in Obsidian that told the tutor how I wanted to learn. This was the part I kept coming back to.

<blockquote><p>“Show me what exists, what is being changed, how it is being changed, and what the result is.”</p></blockquote>

I’d put Claude on the left and Jupyter on the right. I wanted to see a worked example, predict what would happen if I changed one thing, write the code and run it. Then I’d have to explain a number on the screen. If I couldn’t, we’d add another cell that showed the step I’d missed.

I used the same process to improve the course. When the tutor asked me to predict a tokenization convention I’d never seen, I changed the template it used to write every subsequent lesson.

<h2 id="first-step">Five words, 30 weights and one training step</h2>

One of my readings was a [paper on learning from verbal feedback](https://proceedings.mlr.press/v235/stephan24a.html). I wanted to see what else changed when I corrected one answer. I started with a network small enough that I could see every weight. I took one step toward the answer “Paris” for the input “capital France.” Then I tried “Germany.”

The probability of “Paris” went up for that one too. The inputs shared no words. I followed the numbers back through the network. The hidden activations for “Germany” hadn’t changed at all. The two inputs used the same output weights.

With Telos I could leave the model alone and change the evidence it saw. Now I needed to understand how to represent that evidence and how to test whether I was giving it the right information.

<p><a class="button" href="/demos/notebook/">Try my first notebook exercise <span aria-hidden="true">→</span></a></p>

<h2 id="tensor">A prediction I got wrong</h2>

I had four weights. I wanted to multiply three rows of data by those same four numbers. If I asked PyTorch to expand the weights into a three-by-four grid, how much memory would they occupy?

I wrote down 48 bytes. Twelve numbers, four bytes each.

<figure class="tensor-lesson" id="broadcast">
<pre><code>expanded = w.expand_as(X)
product = X * expanded</code></pre>
<div class="tensor-images"><div><b>Data · X</b><div class="grid-weights"><button type="button" aria-label="Data · X · column 1" data-col="0" aria-pressed="false"><span>0.5</span><span>0.9</span><span>0.2</span></button><button type="button" aria-label="Data · X · column 2" data-col="1" aria-pressed="false"><span>0.8</span><span>0.6</span><span>0.3</span></button><button type="button" aria-label="Data · X · column 3" data-col="2" aria-pressed="false"><span>1</span><span>0</span><span>1</span></button><button type="button" aria-label="Data · X · column 4" data-col="3" aria-pressed="false"><span>1</span><span>1</span><span>0</span></button></div><span>48 bytes</span></div><div><b>Expanded weights</b><div class="grid-weights"><button type="button" aria-label="Expanded weights · column 1" data-col="0" aria-pressed="false"><span>1</span><span>1</span><span>1</span></button><button type="button" aria-label="Expanded weights · column 2" data-col="1" aria-pressed="false"><span>2</span><span>2</span><span>2</span></button><button type="button" aria-label="Expanded weights · column 3" data-col="2" aria-pressed="false"><span>1.5</span><span>1.5</span><span>1.5</span></button><button type="button" aria-label="Expanded weights · column 4" data-col="3" aria-pressed="false"><span>0.5</span><span>0.5</span><span>0.5</span></button></div><span>16 bytes</span></div><div><b>Product</b><div class="grid-weights"><button type="button" aria-label="Product · column 1" data-col="0" aria-pressed="false"><span>0.5</span><span>0.9</span><span>0.2</span></button><button type="button" aria-label="Product · column 2" data-col="1" aria-pressed="false"><span>1.6</span><span>1.2</span><span>0.6</span></button><button type="button" aria-label="Product · column 3" data-col="2" aria-pressed="false"><span>1.5</span><span>0</span><span>1.5</span></button><button type="button" aria-label="Product · column 4" data-col="3" aria-pressed="false"><span>0.5</span><span>0.5</span><span>0</span></button></div><span>48 bytes</span></div></div>
<figcaption>I reproduced the values from my September 30 notebook. Select a column to follow the same weight through all three rows.</figcaption>
</figure>

The expanded grid took **16 bytes**. PyTorch showed me three rows, but the stride between rows was zero. Moving down a row took me right back to the same four numbers. It was the result of the multiplication that took 48 bytes.

In October I started turning the notebooks into [short coding exercises](https://github.com/mike-reese/ai-ml-fundamentals-practice) with tests. I wanted to find out if I could do it again from a blank file. Then I’d use what I’d learned in a bigger experiment.

<h2 id="bootstrap">When 16 observations gave me two answers</h2>

On October 7 I wrote [a paired bootstrap in Python](https://github.com/mike-reese/ai-ml-fundamentals-practice/blob/58639bbe3b2b3b4c066a541737ff2277462d854b/src/evalkit/bootstrap.py#L36-L56) with help from my tutor. I took a small set of results and sampled it over and over to see how much the difference between two models could vary.

When I sampled the 16 observations separately, one model looked like a winner. When I kept the eight related pairs together, the [95% interval included zero](https://github.com/mike-reese/ai-ml-fundamentals-practice/blob/58639bbe3b2b3b4c066a541737ff2277462d854b/reps/F04D-L1_paired_bootstrap/results/F04D-L1.json). The difference was how much independent information I’d assumed I had.

<h2 id="fever">Eight days later, 24,648 claims</h2>

I wanted to try that lesson on a real question. Would a small neural network beat logistic regression at checking claims against Wikipedia? I used the [FEVER dataset](https://fever.ai/dataset/fever.html). Lots of claims came from the same page, so I kept pages together when I split and resampled the data.

I asked why a particular piece of evidence linked to the page for “Fox.” My AI tutor traced a problem in the [dataset conversion](https://huggingface.co/datasets/fever/fever/blob/2a74f2909caf2b8656343aeb8203e50bf84dcb56/fever.py#L193). FEVER numbers sentences from zero. The converter treated zero as missing. Across the training set it had marked 95,529 valid references to first sentences as missing.

We [went back to the original data](https://github.com/mike-reese/ai-ml-fundamentals-practice/blob/7f217a9f4194929de762bc0f711a44da38493ae9/scripts/get_data.py#L39-L52). I also changed the Wikipedia source, so I couldn’t isolate the effect of that correction on retrieval.

<h2 id="results">The simpler model won</h2>

The neural network was already behind on validation. I decided to [keep the settings we’d picked](https://github.com/mike-reese/ai-ml-fundamentals-practice/blob/a51c1dd285d02b60c277809750ba10198dd13c40/experiments/X1_fever_model_comparison/claim.json#L3-L32) and publish the result either way.

<figure id="model-comparison" class="measure">
<div class="measure-title">Average macro F1 across three random seeds</div>
<div class="meter-row"><span>Logistic regression</span><span class="meter"><i style="width:55.54%"></i></span><b>0.5554</b></div>
<div class="meter-row"><span>Neural network</span><span class="meter"><i style="width:52.80%"></i></span><b>0.5280</b></div>
<figcaption>Higher is better. Each label gets the same weight. The neural network trailed on all three seeds. We resampled 615 Wikipedia pages together with their claims.</figcaption>
</figure>

<p><a class="button" href="/demos/ml/">Resample the test set <span aria-hidden="true">→</span></a></p>

I chose the question, challenged the assumptions and decided what to hold fixed. My tutor and coding agents helped implement the comparison, run it and analyze the errors. The [results and limitations](https://github.com/mike-reese/ai-ml-fundamentals-practice/blob/07a9c30cc6cf6a8af41996fdaf349ac33d724009/experiments/X1_fever_model_comparison/README.md?plain=1#L177-L201) include a restart to save checkpoints after we’d already seen one score.

I used these ideas a few weeks later when I needed to [test a local model on sales decisions](/work/subconscious-gtm/#validation). You can also open [my practice repository](https://github.com/mike-reese/ai-ml-fundamentals-practice) and work through the exercises.
