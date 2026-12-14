+++
title = "AI and ML fundamentals"
headline = "First-principles ML, retrieval, and transformer internals from tensors to KV caches"
period = "2026-09 to 2026-10"
status = "In progress (13 modules walked through)"
focus = "Tensors, autograd, leakage-safe evaluation, retrieval, and transformer architecture"
stack = ["PyTorch", "scikit-learn", "Hugging Face Transformers", "Tantivy", "SciPy", "Jupyter", "Python"]
summary = "Self-directed ML, retrieval, and transformer curriculum built from first principles. Caught a silent Hugging Face FEVER mirror bug dropping 95,529 of 311,431 evidence lines (lifting gold recall@5 from 0.8255 to 0.8854), published an honest null result on FEVER v1.0 claim verification across 24,648 held-out claims, and verified 13 blank-file implementations against reference libraries (74 tests) across 18 authored notebooks (13 walked through)."
repo_label = "Public practice repo"
repo_url = "https://github.com/mike-reese/ai-ml-fundamentals-practice"
order = 2
+++

## Goal and scope

I designed this curriculum to build mechanical fluency in neural networks, evaluation discipline, retrieval, and transformer internals before moving into inference systems and Telos context research. The full syllabus spans 36 core modules plus 6 owner-requested modules (F37 quantization, F38 k-nearest neighbors, F39 slice evaluation, F40 dataset assembly, F41 RL with verifiable rewards, and F42 compiled prompt programs).

Private course notebooks expose actual tensors, gradients, attention weights, and KV cache layouts at every step rather than hiding math behind framework calls. Ten standalone interactive HTML explainers mirror the notebooks from F07 onward, displaying real state values at every checkpoint. Public blank-file implementations and experiments live in [ai-ml-fundamentals-practice](https://github.com/mike-reese/ai-ml-fundamentals-practice) (21 commits, 74 unit tests).

## Method

Every notebook follows a prediction-then-execution loop on small concrete fixtures before scaling to real datasets or pretrained checkpoints (`Qwen2.5-0.5B-Instruct`). After encountering a bad prediction prompt in F11 that asked for UTF-8 continuation bytes without showing an example first, I enforced a strict grounding rule across subsequent notebooks: every prediction cell must sit below a display-only grounding cell worked on a separate input.

Practice reps forbid copying notebook code. Each mechanism is written from scratch in the `evalkit` package and tested against a pinned reference library (`PyTorch`, `scikit-learn`, `SciPy`, `Tantivy`, or `ranx`).

## Notebooks authored and walked through

Eighteen module notebooks (1,471 total cells, 955 code cells, plus an environment check notebook) and 10 interactive HTML explainers are authored to date. Thirteen modules have been walked through; 3 more (F18, F37, F39) are authored and queued.

| Track | Modules | Notebooks and explainers | Status in progress log |
| --- | --- | --- | --- |
| Core math and evaluation | F01 to F04 (plus F02 alt) | 5 notebooks (452 cells) | Complete with 10 blank-file reps and published experiment X1 |
| Retrieval and ranking | F05 to F07, F38 | 4 notebooks (283 cells), 1 explainer (F07) | Walked through; F06A to F06C reps complete; F07/F38 reps and X2 paused |
| Transformer internals | F11 to F15, F17 | 6 notebooks (491 cells), 6 explainers | Walked through through KV caching; reps deferred for later retrieval practice |
| Queued next | F18, F37, F39 | 3 notebooks (245 cells), 3 explainers | Authored and author-verified (trace identity, quantization, slice evaluation); not yet started |

## Measured experiments

- **Published experiment X1 (FEVER v1.0 claim verification, 2026-10-15).** Tested whether a one-hidden-layer MLP beats multinomial logistic regression on identical TF-IDF features across 615 held-out Wikipedia pages (24,648 test claims, read once after freezing `claim.json`, 3 training seeds, 2,000 page-unit bootstrap resamples). Verdict: **not established**. The MLP scored -0.0275 mean macro-F1 below logistic regression (95% page-unit CI [-0.0331, -0.0218], lower on every seed). Adding Wikipedia evidence improved macro-F1 by +0.013 over claim text alone, and error analysis showed failures turned on token relations that bag-of-words features cannot represent.
- **Data provenance catch during X1.** Auditing the Hugging Face `fever/fever` parquet mirror found that it mapped sentence 0 to -1 (the same sentinel used for null evidence), dropping 95,529 of 311,431 training evidence lines and omitting 4,894 cited Wikipedia pages. Switching to SHA-256-pinned original FEVER files raised gold recall@5 from 0.8255 to 0.8854.
- **Notebook experiment F01-E1 (float32 softmax stability, 5 seeds).** Naive float32 softmax failed across logit scales 50, 80, 100, and 200; max-shifted softmax passed every scale within 5.0e-08 of float64 reference (`supported`).

## Public practice reps

Thirteen reps in [ai-ml-fundamentals-practice](https://github.com/mike-reese/ai-ml-fundamentals-practice) implement core algorithms from scratch and verify them against production libraries (74 tests):

- **Tensors and training (F01 to F03, 6 reps).** Batch-broadcast matrix multiplication from loops (`torch.matmul`), stable softmax (`torch.softmax`), analytical linear MSE gradients and mini-batch SGD (`mse_loss`, `SGD`), logistic regression binary cross-entropy (`BCEWithLogitsLoss`), softmax cross-entropy for both a classifier and a shared-weight candidate scorer (`CrossEntropyLoss`), and manual forward and backward passes for a one-hidden-layer ReLU MLP (`nn.Sequential` with autograd).
- **Leakage-safe evaluation (F04, 4 reps).** Training-only standardizer with group-split check (`StandardScaler`), confusion matrix with per-class precision/recall/F1, macro-F1, and log loss (`sklearn.metrics`), L2 weight-decay step with validation selection (`SGD`), and paired group bootstrap (`scipy.stats.bootstrap`).
- **Lexical retrieval and ranking metrics (F06, 3 reps).** Smoothed TF-IDF (`TfidfVectorizer`), term-at-a-time BM25 over posting lists (`tantivy`), and graded retrieval metrics including precision@k, recall@k, MRR, and nDCG@k with an explicit unanswerable-query policy (`ranx` and `sklearn.metrics`).

## Current status and limits

Active study paused on 2026-10-20 after F17 so I could start the inference engineering curriculum with the core transformer prerequisites in place:

- F01 to F04 are complete with reps and experiment X1.
- F05 to F07, F38, and F11 to F17 were closed on conceptual walkthroughs without formal gates or L2 reps. `F06B-L1` and `F06C-L1` were closed without tutor code review, and four review notes on `F06A-L1` remain unapplied.
- Authored modules F18, F37, and F39, remaining core modules (F08 to F10, F16, F19 to F36, F40 to F42), and published experiments X2 to X9 have not started.
