(() => {
  "use strict";

  const get = id => document.getElementById(id);
  const choices = {
    "V-01a": ["Two jobs at once", "A review starts while a build for the same repository is still running."],
    "V-02a": ["Skipped revision", "Revision 2 enters the log before revision 1."],
    "V-03a": ["Interrupted job", "After a restart, the coordinator still treats an interrupted job as running. The job keeps its build directory."],
    "V-04a": ["Stale result", "Revision 1 is still queued. The coordinator has already accepted a review result or an older build for it."],
    "V-04b": ["Wrong build", "The test passed, but the coordinator accepts a build whose digest differs from the one on the receipt."],
    "V-05a": ["Early cleanup", "Cleanup deletes a build directory while a job still holds its lease."],
    "V-06a": ["Job-specific paths", "The source and Cargo paths include a job number, so the cache key can change between jobs."],
    "V-06b": ["Changing socket path", "The compiler cache sees a different socket path for each job."],
    "V-06c": ["Changing target path", "The build sees the host’s directory key in place of the fixed target path."],
    "V-07a": ["Writable dependencies", "The worker can write to the shared dependency store."],
    "V-07b": ["Copied dependencies", "Each job copies the dependency store instead of sharing one read-only copy."],
    "V-07c": ["Private files in a build", "The sandbox exposes files that the dependency store should keep private."],
    "V-08a": ["Repeated unpacking", "The first job loses the unpacked source files. The second has to unpack them again."],
    "V-08b": ["Another project’s files", "The worker can see another repository’s build directory."],
    "V-09a": ["Lost build cache", "The policy changes while Cargo.lock stays the same. The next job picks a different build directory."],
    "V-10a": ["Skipped checks", "The first revision gets a reduced test run even though there is no earlier pass under the same policy."],
    "V-11a": ["Missing build", "The revision requires a fresh binary. The coordinator skips the build."]
  };
  const labels = { passed: "Pass", failed: "Split", evicted: "Hold" };
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function readResult(wasm, packed) {
    const ptr = Number(packed >> 32n);
    const length = Number(packed & 0xffffffffn);
    if (!ptr || !length) throw new Error("The Rust module returned no result.");
    try {
      const bytes = new Uint8Array(wasm.memory.buffer, ptr, length);
      const result = JSON.parse(decoder.decode(bytes));
      if (result.error) throw new Error(result.error);
      return result;
    } finally {
      wasm.dealloc(ptr, length);
    }
  }

  function call(wasm, method, payload) {
    if (payload === undefined) return readResult(wasm, wasm[method]());
    const bytes = encoder.encode(JSON.stringify(payload));
    const ptr = wasm.alloc(bytes.length);
    if (!ptr) throw new Error("Could not load the example into memory.");
    try {
      new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
      return readResult(wasm, wasm[method](ptr, bytes.length));
    } finally {
      wasm.dealloc(ptr, bytes.length);
    }
  }

  function presets(size, run) {
    const indices = Array.from({ length: size }, (_, i) => i);
    const pairs = run(indices).steps.map(step => step.range).filter(([lo, hi]) => hi === lo + 1);
    const left = pairs.find(([lo]) => lo < size / 2);
    const right = pairs.find(([lo]) => lo >= size / 2);
    return { none: [], one: [right[1]], together: right, apart: [left[1], right[1]] };
  }

  function quantity(n, unit) {
    return n + " " + unit + (n === 1 ? "" : "s");
  }

  function explain(result, preset) {
    const failed = result.evicted_agents.map(i => i + 1);
    if (!failed.length) return "The whole batch passes on the first try.";
    if (failed.length === 1) return "Only the group containing commit " + failed[0] + " keeps failing. Each split clears the other group.";
    if (preset === "together") return "Commits " + failed.join(" and ") + " share every split. The second failure adds no work.";
    if (failed.length === result.wave_size) return "Every commit fails. CI ends up testing every group and every individual commit.";
    const half = Math.ceil(result.wave_size / 2);
    if (failed[0] <= half && failed[failed.length - 1] > half) {
      return "Both halves fail the first split. CI has to split each half again.";
    }
    return "All the failures are in one half. The other half passes in a single run.";
  }

  function draw(result, preset) {
    const runs = result.ci_runs_with_train;
    const baseline = result.ci_runs_without_train;
    const delta = baseline - runs;
    const rounds = result.bisection_rounds + 1;
    get("verdict").textContent = delta > 0 ? "Batching saves " + quantity(delta, "run")
      : delta < 0 ? "Batching adds " + quantity(-delta, "run") : "Both take " + baseline + " runs";
    get("counts").textContent = quantity(runs, "run") + " in " + quantity(rounds, "round")
      + " with batching. Testing each commit separately takes " + baseline + " runs.";
    get("reason").textContent = explain(result, preset);
    const rows = Array.from({ length: rounds }, (_, i) => {
      const row = element("li", "");
      row.append(element("span", "Round " + (i + 1), "row-name"), element("div", "", "tests"));
      return row;
    });
    for (const step of result.steps) {
      const [lo, hi] = step.range;
      const name = lo === hi ? String(lo + 1) : (lo + 1) + "–" + (hi + 1);
      const block = element("span", labels[step.status] + " " + name, "test " + step.status);
      block.style.gridColumn = (lo + 1) + " / " + (hi + 2);
      rows[step.round - 1].lastElementChild.append(block);
    }
    get("rounds").replaceChildren(...rows);
  }

  function mountSimulation(wasm) {
    const sizeInput = get("batch-size");
    const jobs = get("parallel-jobs");
    const commits = get("commits");
    const cases = get("presets");
    let failures = [];
    let preset = "together";
    let examples;
    for (let i = 4; i <= 16; i++) sizeInput.append(new Option(String(i), String(i)));
    sizeInput.value = "8";
    jobs.value = "2";

    function run(indices) {
      return call(wasm, "run_merge_train_json", {
        wave_size: Number(sizeInput.value),
        poison_indices: indices,
        speculation_depth: Number(jobs.value)
      });
    }

    function render() {
      const result = run(failures);
      failures = result.poison_indices;
      preset = Object.keys(examples).find(key => examples[key].join() === failures.join());
      for (const button of cases.children) {
        button.setAttribute("aria-pressed", String(button.dataset.case === preset));
      }
      for (const button of commits.children) {
        const fails = failures.includes(Number(button.dataset.index));
        button.setAttribute("aria-pressed", String(fails));
        button.lastElementChild.textContent = fails ? "Fail" : "Pass";
      }
      draw(result, preset);
    }

    function resize() {
      const size = Number(sizeInput.value);
      examples = presets(size, run);
      failures = preset ? examples[preset] : failures.filter(i => i < size);
      get("schedule").style.setProperty("--size", String(size));
      get("schedule").classList.toggle("large", size > 8);
      commits.replaceChildren();
      for (let i = 0; i < size; i++) {
        const button = element("button", "");
        button.type = "button";
        button.dataset.index = String(i);
        button.setAttribute("aria-label", "Commit " + (i + 1) + " fails");
        button.append(element("strong", String(i + 1)), element("span", ""));
        button.addEventListener("click", () => {
          failures = failures.includes(i) ? failures.filter(value => value !== i) : [...failures, i];
          render();
        });
        commits.append(button);
      }
      render();
    }

    for (const button of cases.children) {
      button.addEventListener("click", () => {
        failures = examples[button.dataset.case];
        render();
      });
    }
    sizeInput.addEventListener("change", resize);
    jobs.addEventListener("change", render);
    resize();
    get("simulator").hidden = false;
    get("example").hidden = true;
  }

  function mountReceipt(wasm) {
    const sample = call(wasm, "sample_signed_receipt_json");
    const original = JSON.parse(sample.payload_json).commit;
    const position = sample.payload_json.indexOf(original) + 1;
    const button = get("change-byte");
    let changed = false;

    function check() {
      const bytes = encoder.encode(sample.payload_json);
      if (changed) bytes[position] ^= 1;
      const payload = decoder.decode(bytes);
      const commit = JSON.parse(payload).commit;
      const result = call(wasm, "verify_receipt_json", {
        payload_json: payload, public_key_hex: sample.public_key_hex, signature_hex: sample.signature_hex
      });
      get("receipt-commit").replaceChildren(commit[0], element("mark", commit[1]), commit.slice(2));
      get("receipt-hash").textContent = result.payload_sha256;
      get("receipt-status").textContent = result.valid
        ? "The Ed25519 signature matches the original sample."
        : "The Ed25519 signature no longer matches this sample.";
      get("receipt-status").classList.toggle("mismatch", !result.valid);
      button.textContent = changed ? "Restore original" : "Change one byte";
    }

    button.addEventListener("click", () => {
      changed = !changed;
      check();
    });
    check();
    get("receipt").hidden = false;
  }

  function mountTraces(files) {
    const select = get("variant");
    get("check-summary").textContent = "I used " + files.checker + " to check " + files.ruleCount
      + " rules. Each of the " + files.cases.length + " deliberately broken variants violated its expected rule. These are saved traces from that run.";
    for (const example of files.cases) {
      select.append(new Option(example.id + " · " + choices[example.id][0], example.id));
    }
    select.value = "V-04a";

    function show() {
      const example = files.cases.find(item => item.id === select.value);
      get("consequence").textContent = choices[example.id][1];
      get("invariant").textContent = example.invariant;
      const rows = example.trace.map(step => {
        const row = element("li", "");
        row.append(element("code", step.action), element("code", step.fields.join("\n")));
        return row;
      });
      get("states").replaceChildren(...rows);
    }

    select.addEventListener("change", show);
    show();
    get("check-summary").hidden = false;
    get("trace").hidden = false;
  }

  async function start() {
    if (typeof mergeTrainFiles === "undefined") return;
    mountTraces(mergeTrainFiles);
    if (typeof WebAssembly === "undefined") return;
    try {
      const bytes = Uint8Array.from(atob(mergeTrainFiles.wasm), char => char.charCodeAt(0));
      const { instance } = await WebAssembly.instantiate(bytes);
      mountSimulation(instance.exports);
      mountReceipt(instance.exports);
    } catch (error) {
      console.error("The local WebAssembly example could not start.", error);
    }
  }

  start();
})();
