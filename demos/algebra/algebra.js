(() => {
  const get = id => document.getElementById(id)
  const first = get('first')
  const second = get('second')
  const checks = ['links', 'typos']
  const requests = checks.flatMap(a => [[a], ...checks.map(b => [a, b])])
  const pairs = requests.flatMap((_, i) => requests.slice(i + 1).map((_, j) => [i, i + j + 1]))
  const size = ([i, j]) => requests[i].length + requests[j].length
  pairs.sort((a, b) => size(a) - size(b))
  const keys = {
    ordered: items => items.join('+'),
    count: items => String(items.length),
    sort: items => [...items].sort().join('+'),
    unique: items => [...new Set(items)].sort().join('+')
  }

  function compare(key, i, j) {
    const a = requests[i]
    const b = requests[j]
    const left = key(a)
    const right = key(b)
    const same = checks.every(check => a.includes(check) === b.includes(check))
    return { a, b, left, right, same, wrong: same !== (left === right) }
  }

  function choose(i, j) {
    first.selectedIndex = i
    second.selectedIndex = j
    showPair()
  }

  function showPair() {
    const key = keys[get('methods').querySelector('input:checked').id]
    const i = first.selectedIndex
    const j = second.selectedIndex
    const { a, b, left, right, same, wrong } = compare(key, i, j)
    const failures = pairs.filter(([x, y]) => compare(key, x, y).wrong)
    const examples = failures.length ? failures : pairs
    const current = examples.findIndex(([x, y]) => x === Math.min(i, j) && y === Math.max(i, j))
    get('key-first').textContent = left
    get('key-second').textContent = right
    get('outcome').classList.toggle('error', wrong)
    get('outcome').textContent = same
      ? wrong ? 'The same work runs twice.' : 'The first result gets reused.'
      : wrong ? 'The wrong result gets reused.' : 'The requests stay separate.'
    if (i === j) {
      get('reason').textContent = 'The requests match exactly. Try changing one of the lists.'
    } else if (same) {
      get('reason').textContent = a.length === b.length
        ? 'Swapping the order should leave the key alone.'
        : 'Asking for ' + a[0] + ' twice still takes just one check.'
    } else if (wrong) {
      const missing = b.find(check => !a.includes(check))
      const extra = a.find(check => !b.includes(check))
      get('reason').textContent = missing
        ? 'The lists are the same length, but the first result says nothing about ' + missing + '.'
        : 'A problem with ' + extra + ' could fail the next request even though it only asks about ' + b[0] + '.'
    } else {
      get('reason').textContent = 'These requests cover different checks, so they need different keys.'
    }
    get('equation').textContent = 'key(' + a.join(', ') + ')' + (same ? ' = ' : ' ≠ ') + 'key(' + b.join(', ') + ')'
    const report = failures.length
      ? failures.length + ' of ' + pairs.length + ' pairs fail with this key.'
      : 'All ' + pairs.length + ' pairs pass with this key.'
    if (report !== get('tally').textContent) get('tally').textContent = report
    get('another').textContent = failures.length
      ? wrong ? 'Show another failure' : 'Find a failure'
      : 'Try another pair'
    get('another').onclick = () => choose(...examples[(current + 1) % examples.length])
  }

  for (const select of [first, second]) {
    requests.forEach((items, index) => select.add(new Option(items.join(', '), String(index))))
    select.addEventListener('change', showPair)
  }
  get('methods').addEventListener('change', showPair)
  choose(2, 4)
  get('sample').hidden = false

  const { runs, threshold } = recordedBuilds
  const stage = get('stage')
  const labels = {
    'initial-build': 'Build the app',
    'telemetry-add': 'Add telemetry',
    'parity-substrate': 'Track parity',
    'process-ontology': 'Model processes',
    'rust-conversion': 'Convert to Rust'
  }
  const score = value => value === null ? 'Failed' : value.toFixed(2)
  const paired = s => s.control !== null && s.algebra !== null
  const gain = s => Math.round(100 * (s.algebra - s.control))
  const met = s => paired(s) && gain(s) >= Math.round(100 * threshold)
  const change = s => (gain(s) < 0 ? '−' : gain(s) > 0 ? '+' : '') + score(Math.abs(gain(s)) / 100)

  function showStage() {
    const selected = runs.map(run => run.stages[stage.selectedIndex])
    const [one, two] = selected
    get('caption').textContent = 'Recorded scores and proof counts for stage ' + (stage.selectedIndex + 1)
    selected.forEach((s, index) => {
      const cell = row => get(row).cells[index + 1]
      cell('control').textContent = score(s.control)
      cell('algebra').textContent = score(s.algebra)
      cell('gain').textContent = paired(s) ? change(s) : 'No pair'
      cell('gain').classList.toggle('met', met(s))
      cell('proofs').textContent = s.proved + ' of ' + s.goals
    })
    let reading
    if (selected.some(s => !paired(s))) {
      reading = selected.map((s, index) => {
        const arm = s.control === null ? 'the version without a supplied design' : 'the version with algebra'
        return 'In ' + runs[index].id + ', ' + arm + ' passed ' + s.tests.join(' of ') + ' Rust tests.'
      }).join(' ') + ' The judge returned no score for either failure.'
    } else if (met(one) && !met(two)) {
      reading = 'The gain cleared my target on the first run. It fell to ' + change(two) + ' on the repeat.'
    } else if (selected.every(s => gain(s) < 0)) {
      reading = 'Z3 proved every claim it checked in ' + runs[0].id + '. The judge still gave the code with algebra a lower score on both runs.'
    } else if (gain(one) === 0) {
      reading = 'The first two versions tied. On the repeat the score improved by ' + score(gain(two) / 100) + ', below my target.'
    } else {
      reading = 'The score improved by ' + score(gain(one) / 100) + ' on both runs. Neither gain met my target.'
    }
    get('reading').textContent = reading
  }

  get('original').textContent = runs[0].id
  get('repeat').textContent = runs[1].id + ' (repeat)'
  runs[0].stages.forEach(({ name }, index) => stage.add(new Option((index + 1) + '. ' + labels[name], name)))
  stage.selectedIndex = runs[0].stages.findIndex(met)
  stage.addEventListener('change', showStage)
  showStage()
  const scored = runs.flatMap(r => r.stages).filter(paired)
  get('target').textContent = 'Z3 checked the design rules. A separate model scored the code from 0 to 1. Before the runs, I set a minimum gain of ' + score(threshold) + ' for algebra at every stage with two scores.'
  get('conclusion').textContent = 'Only ' + scored.filter(met).length + ' of ' + scored.length + ' pairs met my target. In both runs, one version failed the Rust tests at the last stage, leaving me without a pair of scores.'

  for (const run of runs) {
    const group = get('totals').createTBody()
    const id = document.createElement('th')
    id.colSpan = 3
    id.scope = 'rowgroup'
    id.textContent = run.id
    group.insertRow().append(id)
    for (const total of run.totals) {
      const row = group.insertRow()
      const arm = document.createElement('th')
      arm.scope = 'row'
      arm.textContent = total.arm === 'control' ? 'No supplied design' : 'Algebra + Z3'
      row.append(arm)
      row.insertCell().textContent = total.tokens.toLocaleString('en-US')
      row.insertCell().textContent = Math.round(total.seconds / 60)
    }
  }
  const savings = runs.map(run => {
    const control = run.totals.find(t => t.arm === 'control')
    const algebra = run.totals.find(t => t.arm === 'algebraic')
    return Math.round(100 * (1 - algebra.tokens / control.tokens)) + '% in ' + run.id
  })
  get('savings').textContent = 'The agent with algebra used fewer tokens in both runs, down ' + savings.join(' and ') + '. Its build time was shorter only on the first run.'
  get('builds').hidden = false
})()
