(() => {
  const get = id => document.getElementById(id)
  const put = (id, value) => { get(id).textContent = value }
  const sample = [
    { id: '0042', part: 'Bolt' },
    { id: '42', part: 'Washer' }
  ]
  const orders = {
    catalog: { name: 'Catalog', crew: 'Catalog', plan: ['schema'], needs: [] },
    data: { name: 'Test file', crew: 'Data', plan: ['dealer-data'], needs: [] },
    import: { name: 'Importer', crew: 'Import', plan: ['dealer-import'], needs: ['catalog', 'data'] }
  }
  const routes = { writer: 'catalog', 'dealer-data': 'data', 'dealer-import': 'import' }
  const keys = Object.keys(orders)
  const owner = key => orders[key].crew + '-7'
  const actions = [...get('queue').querySelectorAll('.choices button')]
  let jobs, main, release, history

  function write(rows, schema, writer) {
    const saved = new Map()
    const attempts = rows.map(row => {
      const id = writer === 'text' ? row.id : String(Number(row.id))
      const allowed = schema === 'padded' || !/^0\d/.test(id)
      if (allowed) saved.set(id, row.part)
      return row.part + ' → ' + (allowed ? id : 'rejected')
    })
    return { preview: attempts.join(' · '), saved }
  }

  function matchesSample({ saved }) {
    return saved.size === sample.length && sample.every(row => saved.get(row.id) === row.part)
  }

  function installed() {
    return write(main['dealer-data']?.value || [], main.schema?.value, main.writer?.value)
  }

  function required(key) {
    return [...new Set([...orders[key].plan, ...Object.keys(jobs[key]?.edits || {})])]
  }

  function merged(key, repo) {
    const edit = jobs[key]?.edits[repo]
    return Boolean(edit && main[repo]?.revision === edit.revision)
  }

  function accepted(key) {
    const job = jobs[key]
    return job?.review?.passed === true && job.review.agent !== job.builder
  }

  function done(key) {
    return accepted(key) && required(key).every(repo => merged(key, repo))
  }

  function waitingFor(key) {
    return orders[key].needs.filter(other => !done(other))
  }

  function ready() {
    return keys.filter(key => !jobs[key] && !waitingFor(key).length)
  }

  function dispatch(key, format) {
    if (!ready().includes(key)) return
    const revision = history.filter(event => event.job === key && event.type === 'dispatch').length + 1
    const edit = value => ({ revision, value })
    const edits = key === 'catalog' ? { schema: edit('padded'), writer: edit(format) }
      : key === 'data' ? { 'dealer-data': edit(sample.map(row => ({ ...row }))) }
      : { 'dealer-import': edit(installed()) }
    jobs[key] = { edits, builder: owner(key) }
    const detail = key === 'catalog' ? ' with ' + (format === 'text' ? 'text' : 'numeric') + ' IDs' : ''
    history.push({ type: 'dispatch', job: key, text: owner(key) + ' prepared ' + Object.keys(edits).join(' and ') + detail + '.' })
  }

  function merge(key, repo) {
    if (!accepted(key) || waitingFor(key).length || !jobs[key].edits[repo] || merged(key, repo)) return
    main[repo] = jobs[key].edits[repo]
    history.push({ text: 'Merged ' + repo + ' into development.' })
  }

  function review(key, agent) {
    const job = jobs[key]
    if (!job || job.review || !agent || agent === job.builder || waitingFor(key).length) return
    const edits = job.edits
    let passed, result
    if (key === 'catalog') {
      const test = write(sample, edits.schema.value, edits.writer.value)
      passed = matchesSample(test)
      result = passed ? 'Both parts kept their IDs.' : 'Both parts used 42. Only the washer remained.'
    } else if (key === 'data') {
      const rows = edits['dealer-data'].value
      passed = rows.length === sample.length && sample.every((r, i) => r.id === rows[i].id && r.part === rows[i].part)
      result = passed ? 'Both rows matched the sample.' : 'The test file changed a row.'
    } else {
      passed = matchesSample(edits['dealer-import'].value)
      result = passed ? 'Both rows matched the catalog.' : 'A part was missing.'
    }
    job.review = { agent, passed }
    history.push({ type: 'review', text: agent + (passed ? ' accepted ' : ' rejected ') + orders[key].name + '. ' + result })
    if (required(key).length === 1) merge(key, required(key)[0])
  }

  function reset() {
    main = {}
    jobs = {}
    history = []
    release = 'pending'
    get('text').checked = true
    get('audit').open = false
  }

  function act(id) {
    if (id === 'reset' || id === 'again') reset()
    if (id === 'dispatch') ready().forEach(key => dispatch(key, get('text').checked ? 'text' : 'number'))
    if (id === 'review') {
      let count = history.filter(event => event.type === 'review').length
      for (const key of keys) {
        if (jobs[key] && !jobs[key].review) review(key, 'Review-' + ++count)
      }
    }
    if (id === 'retry' && jobs.catalog?.review?.passed === false) {
      delete jobs.catalog
      dispatch('catalog', 'text')
    }
    if (id === 'merge-schema') merge('catalog', 'schema')
    if (id === 'merge-writer') merge('catalog', 'writer')
    if (['hold', 'approve'].includes(id) && done('import') && release !== 'approve' && release !== id) {
      release = id
      history.push({ text: id === 'approve' ? 'Owner approved the sample release.' : 'Owner kept the change in development.' })
    }
  }

  function status(key) {
    const needs = waitingFor(key)
    if (needs.length) return 'Needs ' + needs.map(k => orders[k].name.toLowerCase()).join(' and ')
    if (!jobs[key]) return 'Ready'
    if (!jobs[key].review) return 'Awaiting review'
    if (!accepted(key)) return 'Needs revision'
    if (done(key)) return 'Merged'
    const landed = required(key).filter(repo => merged(key, repo))
    return landed.length ? 'Only ' + landed.join(' and ') + ' merged' : 'Passed review'
  }

  function audit() {
    const branches = get('branches')
    branches.replaceChildren()
    for (const key of keys) {
      for (const repo of required(key)) {
        const name = document.createElement('dt')
        const state = document.createElement('dd')
        const edit = jobs[key]?.edits[repo]
        name.textContent = repo
        if (!orders[key].plan.includes(repo)) name.textContent += ' (extra edit)'
        state.textContent = edit ? 'Draft ' + edit.revision + (merged(key, repo) ? ' merged' : ' missing') : 'No draft'
        branches.append(name, state)
      }
    }
    const planned = orders.catalog.plan.every(repo => merged('catalog', repo))
    put('check', !jobs.catalog ? 'The catalog plan lists only schema. Dispatch the job to see what else changes.'
      : done('catalog') ? 'Both the planned schema change and the extra writer edit have merged.'
      : planned ? 'The plan would release the importer. The branch check finds the missing writer and keeps the job open.'
      : 'The planned schema change is still missing. Both checks keep the catalog job open.')
    const events = history.length ? history : [{ text: 'No jobs dispatched yet.' }]
    get('history').replaceChildren(...events.map(event => {
      const li = document.createElement('li')
      li.textContent = event.text
      return li
    }))
  }

  function show(headline, reason, preview, ...buttons) {
    put('headline', headline)
    put('reason', reason)
    put('preview', preview)
    get('preview').hidden = !preview
    for (const button of actions) button.hidden = !buttons.includes(button.id)
  }

  function render() {
    for (const key of keys) put(key + '-state', status(key))
    put('release-state', !done('import') ? 'Needs importer' : release === 'approve' ? 'Sample approved'
      : release === 'hold' ? 'On hold' : 'Awaiting approval')
    get('format').hidden = Boolean(jobs.catalog)
    audit()
    const catalog = jobs.catalog
    if (!catalog) {
      put('dispatch', 'Dispatch both jobs')
      const proposal = write(sample, 'padded', get('text').checked ? 'text' : 'number')
      return show('Two jobs can start together', 'The catalog crew can change how IDs are stored while the data crew builds the test file. The importer needs both.', proposal.preview, 'dispatch')
    }
    const draft = write(sample, catalog.edits.schema.value, catalog.edits.writer.value)
    if (!catalog.review) {
      return show(done('data') ? 'Only the catalog needs a second look' : 'The drafts are ready for review',
        done('data') ? 'The writer now keeps the zeros. The test file already merged, so its crew can move on.'
          : 'The catalog agent edited two repositories. A separate agent will check the drafts against the two original parts.', draft.preview, 'review')
    }
    if (!accepted('catalog')) {
      return show('The reviewer sent the catalog back', 'Converting the IDs to numbers left just the washer. The test file passed its own check and merged into development.', draft.preview, 'retry')
    }
    if (!done('catalog')) {
      const schema = merged('catalog', 'schema')
      const writer = merged('catalog', 'writer')
      if (schema) return show('The plan says done too soon', 'The schema allows leading zeros, but the old writer still drops them. The importer waits for the second branch.', installed().preview, 'merge-writer')
      if (writer) return show('The old schema rejects the bolt', 'The writer keeps the zeros now. The importer waits until the schema accepts them too.', installed().preview, 'merge-schema')
      return show('Both drafts passed review', 'The test file merged. The catalog plan lists only the schema, but the agent also edited the writer. Merge either branch first.', draft.preview, 'merge-schema', 'merge-writer')
    }
    const preview = installed().preview
    if (!jobs.import) {
      put('dispatch', 'Dispatch importer')
      return show('The importer can start', 'Both catalog branches and the test file are in development. The import crew can now use them together.', preview, 'dispatch')
    }
    if (!jobs.import.review) return show('Did both parts make it through?', 'The import crew ran the test file against the merged catalog. The reviewer will compare each saved part with its original row.', preview, 'review')
    if (!done('import')) return show('The import failed review', 'The saved parts differ from the test file. Production stays on hold.', preview, 'again')
    if (release === 'approve') return show('You approved the sample release', 'The catalog kept both parts. The agents could merge into development, but only you could approve this release. Nothing was deployed.', preview, 'again')
    if (release === 'hold') return show('The changes stay in development', 'The queue is clear. The sample release will wait for your approval.', preview, 'again', 'approve')
    show('Both parts survived the import', 'The reviewer checked both rows and the importer merged into development. As the owner, you decide what goes to production.', preview, 'hold', 'approve')
  }

  function replay() {
    const key = routes[get('failure').value]
    const claim = owner(key)
    const sessions = { case: claim.toLowerCase(), exact: claim, other: orders[key].crew + '-8', stopped: '' }
    const labels = { case: ' (lowercase)', exact: ' (exact match)', other: ' (another agent)' }
    const control = get('session')
    for (const option of control.options) {
      const id = sessions[option.value]
      option.textContent = id ? id + labels[option.value] : 'None'
    }
    const live = sessions[control.value]
    const exact = live === claim
    const same = live.toLowerCase() === claim.toLowerCase()
    put('route', orders[key].crew + ' crew')
    put('claim', claim)
    put('old-result', exact ? 'Keep assigned' : 'Requeue')
    put('new-result', same ? 'Keep assigned' : 'Requeue')
    put('consequence', exact ? 'The session name matches exactly. Both checks leave the job with its owner.'
      : same ? 'Only the capitalization changed. Reopening the job could give a second agent the same work.'
      : live ? 'Another agent is running, but the owner stopped. A new agent can take this job.'
      : 'The owner stopped. The crew can assign the job again.')
  }

  get('queue').addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button.hidden) return
    act(button.id)
    render()
    if (button.hidden || button.id === 'reset') {
      const next = get('format').hidden ? actions.find(action => !action.hidden) : get('text')
      next.focus()
    }
  })
  get('format').addEventListener('change', render)
  get('cleanup').addEventListener('change', replay)
  reset()
  render()
  replay()
  get('queue').hidden = false
  get('cleanup').hidden = false
})()
