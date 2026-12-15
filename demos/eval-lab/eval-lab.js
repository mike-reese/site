(() => {
  const { runs, original, later } = g001Retrieval
  const byId = id => document.getElementById(id)
  const score = value => value.toFixed(2)
  const difference = (question, arm) => Math.round(100 * (question[arm].score - question.code.score))
  const count = flags => flags.filter(Boolean).length
  const questions = runs.flatMap(run => run.questions.map(question => ({ ...question, model: run.model })))
  const n = runs[0].questions.length
  const majority = Math.floor(n / 2) + 1

  function add(parent, tag, text, scope) {
    const element = document.createElement(tag)
    element.textContent = text
    if (scope) element.scope = scope
    parent.append(element)
    return element
  }

  function showTally(arm, threshold) {
    const table = byId(arm)
    table.replaceChildren(table.caption)
    const heading = table.createTHead().insertRow()
    add(heading, 'th', 'Rule', 'col')
    for (const run of runs) {
      const header = add(heading, 'th', run.model, 'col')
      add(header, 'small', run.id)
    }

    const checks = [
      ['Answer score', n, q => difference(q, arm) >= threshold],
      ['Fewer tokens', majority, q => q[arm].tokens < q.code.tokens],
      ['Less time', majority, q => q[arm].seconds < q.code.seconds]
    ]
    const rows = table.createTBody()
    const passed = runs.map(() => true)
    for (const [label, minimum, test] of checks) {
      const row = rows.insertRow()
      const title = add(row, 'th', label, 'row')
      add(title, 'small', minimum === n ? `All ${n}` : `At least ${minimum}`)
      runs.forEach((run, i) => {
        const answers = run.questions.map(test)
        const yes = count(answers)
        passed[i] &&= yes >= minimum
        const cell = add(row, 'td', `${yes} of ${n}`)
        if (yes > 0 && yes < n) {
          const names = run.questions.filter((_, j) => answers[j]).map(q => q.name)
          cell.setAttribute('aria-label', cell.textContent + '. Passed on ' + names.join(', ') + '.')
        }
        const marks = add(cell, 'span', '')
        marks.className = 'marks'
        marks.setAttribute('aria-hidden', 'true')
        for (const hit of answers) {
          const mark = add(marks, 'span', '')
          if (hit) mark.className = 'met'
        }
      })
    }
    return passed
  }

  function showRecords(run) {
    const table = add(byId('records'), 'table', '')
    table.className = 'readings'
    add(table, 'caption', `${run.id} · ${run.model}`)
    const columns = table.createTHead().insertRow()
    for (const name of ['Input', 'Score', 'Tokens', 'Seconds']) add(columns, 'th', name, 'col')
    run.questions.forEach((question, i) => {
      const group = table.createTBody()
      const topic = add(group.insertRow(), 'th', `${i + 1}. ${question.name}`, 'rowgroup')
      topic.colSpan = 4
      for (const [label, answer] of [['Code alone', question.code], ['Algebra + Z3', question.algebra], ['Prose', question.prose]]) {
        const row = group.insertRow()
        add(row, 'th', label, 'row')
        add(row, 'td', score(answer.score))
        add(row, 'td', answer.tokens.toLocaleString('en-US'))
        add(row, 'td', answer.seconds.toFixed(3))
      }
    })
  }

  function update() {
    const before = byId('original').checked
    const threshold = Math.round(100 * (before ? original : later))
    const passed = showTally('algebra', threshold)
    showTally('prose', threshold)

    const hits = questions.filter(q => difference(q, 'algebra') >= threshold)
    const title = byId('verdict')
    title.replaceChildren()
    add(title, 'span', `${hits.length} of ${questions.length}`)
    title.append(before ? ' answers cleared the floor.' : ' answers met the higher target.')
    const ranked = questions.slice().sort((a, b) => difference(a, 'algebra') - difference(b, 'algebra'))
    const q = before ? ranked[0] : ranked.at(-1)
    const from = score(q.code.score)
    const to = score(q.algebra.score)
    const saved = (q.code.seconds - q.algebra.seconds).toFixed(1)
    byId('example').textContent = before
      ? `${q.model} saved ${saved} seconds on the ${q.name} question, the only one it answered faster. Its score fell from ${from} to ${to}.`
      : `I tried this target after the runs. The biggest gain was ${score(difference(q, 'algebra') / 100)}. On the ${q.name} question, ${q.model} went from ${from} to ${to}.`
    byId('outcome').textContent = `I needed both models to meet all three rules. ${count(passed) === 0 ? 'Neither did.' : count(passed) === runs.length ? 'Both did.' : 'Only one did.'}`
  }

  byId('floor').textContent = `Up to ${score(-original)} lower`
  byId('target').textContent = `At least ${score(later)} higher`
  const savings = runs.map(run => {
    const wins = run.questions.filter(q => q.algebra.tokens < q.prose.tokens).length
    return `${wins} of ${n} questions in ${run.id}`
  })
  byId('prose-result').textContent = `I got one comparison right. Algebra used fewer tokens than prose on ${savings.join(' and ')}.`
  runs.forEach(showRecords)
  byId('rule').addEventListener('change', update)
  update()
  byId('comparison').hidden = false
})()
