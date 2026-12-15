I thought that if I gave a coding agent a design it could check with a solver, it could reuse some of that reasoning. I expected better code and less work for the model.

The agent sometimes used fewer tokens. The quality gain I set out to find never held across a full build. On a separate reading task, the results depended on which model I used.

## The arms

An arm is one version of the setup. I gave each version the same task in a separate workspace and changed the design material I supplied. In the build tests the agent carried its own code forward from stage to stage. In the retrieval test it answered questions about existing code.

{{arms}}

I varied the length of the task, the kind of instructions, the model and the starting code across conditions. I compare versions within the same run.

## Results

For a build to pass, the version with algebraic docs had to gain at least 0.1 on the judge’s 0 to 1 scale at every scored stage. For retrieval, I originally allowed accuracy to fall by as much as 0.1 if the agent also saved time and tokens. I tried the higher target on retrieval after seeing the runs.

[Try both retrieval rules](/demos/eval-lab/) or [read about the grader I had to fix](/work/experiment-harness/).

Each dot shows how far the score moved from the version with no supplied documents. The line through zero is a tie. The chart uses the later, stricter target for retrieval.

{{figure}}

{{spread}}

## Totals

Each row compares a version with the control in the same run. A negative token or time difference means the agent used less. Open any condition for the stage results and run records. A failed run can still have scores from earlier stages.

{{totals}}

The complexity column describes how many paths the code can take. For changes ending in Rust, the measurement comes from the last Python stage. Some other measurements include a large amount of vendored code, so I don’t pool them.

## Details

<span id="what-quality-means"></span>

### How I graded the builds

A separate judge read the code. It rated each quality from 0 to 4. For most qualities, 4 means it found no defects. For change locality the judge looked at how much code would need to change for three planned requests.

| Quality | Weight | Basis for the judge's rating |
|---|---:|---|
| Ownership | 20 | Rules have one owner; functions do not mix unrelated jobs. |
| Boundaries | 15 | Components do not rely on another component's private state. |
| Change locality | 20 | Three planned changes can be added without reworking existing parts. |
| Contracts | 15 | States, write decisions, and failures have clear definitions. |
| Simplicity | 10 | No redundant state or unused layers. |
| Readability | 10 | Names and concepts stay clear and consistent. |
| Testability | 10 | Checks and state changes can be tested in isolation. |

I combined these ratings into a weighted score between 0 and 1. I used a different rubric for retrieval.

### Limits

- Three conditions used different models across runs. Those comparisons can’t tell me how much one model would vary on its own.
- I used Claude Fable 5.1 to judge the first condition and Claude Opus 5.5 for the others. The change of judge limits comparisons.
- All the tests used one application. The results tell me very little about anyone else’s codebase.

<span id="data-and-methods"></span>

### Data and methods

{{data_methods}}
