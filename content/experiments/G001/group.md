Across six tested conditions, no algebra arm met the +0.1 quality target. That target was set before the build runs and applied to retrieval after its runs. **No docs** is the code-only control: it receives no supplementary documentation about the codebase. Judged quality was usually close to that control. Builder token and time effects changed with the task. These are small, descriptive comparisons on one application, not an estimate of the method's effect on coding agents generally.

## Results at a glance

The build rule required a **+0.1 quality gain at every scored stage**. Retrieval now uses the same quality target in a retrospective analysis. Each row below compares an arm with No docs in the same run. The [quality rubric](#what-quality-means) explains the score.

{{totals}}

**How to read this:** Positive quality Δ favors the named arm. Negative token or time Δ means the builder used less. The experiments used different tasks, models, and in the first condition a different judge; do not pool these rows into one effect size. Failed runs can still contain scored earlier stages. Each condition page shows which stage failed.

**Cyclomatic complexity:** For Rust-conversion conditions, Python CC comes from the final Python stage before conversion. The retrieval condition builds no code, and the large-codebase measurements include about 400,000 lines of vendored code. These values are descriptive and cannot support one aggregate complexity effect across conditions.

## What was compared

Within a run, each arm got the same task and prompts in its own workspace. The control had no supplied design docs; other arms received prose or algebraic design material, sometimes with z3 proofs. The agent built one application in stages, or answered questions about its code in the retrieval condition. Each stage built on that arm's own prior work.

{{arms}}

**Hypothesis:** {{hypothesis}}

The conditions change task length, prompt style, starting code, available design material, or builder model. They are separate scoped comparisons, not a sequence that isolates one factor between every row. Select a condition above for its stage results and run records.

<span id="what-quality-means"></span>

## What quality means

A separate judge read each arm's code and rated seven qualities. The weighted score runs from 0 to 1. The rule for build conditions required an algebra arm to beat No docs by at least **0.1 at every scored stage of every counted run**. Retrieval now uses the same +0.1 quality target, recalculated after the runs; it also requires token and time savings. Retrieval used a different rubric, so its quality scores should not be pooled with build scores.

| Quality | Weight | Basis for the judge's rating |
|---|---:|---|
| Ownership | 20 | Rules have one owner; functions do not mix unrelated jobs. |
| Boundaries | 15 | Components do not rely on another component's private state. |
| Change locality | 20 | Three planned changes can be added without reworking existing parts. |
| Contracts | 15 | States, write decisions, and failures have clear definitions. |
| Simplicity | 10 | No redundant state or unused layers. |
| Readability | 10 | Names and concepts stay clear and consistent. |
| Testability | 10 | Checks and state changes can be tested in isolation. |

Each quality is rated 0–4 by defects the judge can point to; 4 means none found. Change locality instead counts how many of the three planned changes need rework. The weighted rating is divided by 4. For retrieval, the judge rated seven sections of each answer against the code, then divided the total by 28.

## Variation and limits

{{spread}} With one to three runs per condition, small differences are hard to separate from run variation.

- Three conditions use different builder models across runs, so those runs are not repeats.
- The first condition used Claude Fable 5.1 as judge; the others used Claude Opus 5.5. Scores across that change are not directly comparable.
- All conditions build or read the same application. The findings do not establish results on other codebases.
- A run marked failed can retain scores from earlier stages. The table names its status and the number of shared scored stages.

## Inspect the evidence - arm quality score delta from control

{{figure}}

The calculation is arm score - control (no documentation) at each scored stage, on one zero line. All conditions now use a +0.1 quality target. Retrieval's target was chosen after its runs; its original rule allowed a 0.1 correctness loss. The condition pages hold stage checks, failure details, and run IDs. The [Telos project](/work/telos/) explains the larger idea behind algebraic charters.

<span id="data-and-methods"></span>

## Data and methods

{{data_methods}}
