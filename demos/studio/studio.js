(() => {
  'use strict'

  const byId = id => document.getElementById(id)
  const write = (id, text) => {
    if (byId(id).textContent !== text) byId(id).textContent = text
  }
  const runs = [
    { commit: 'A', old: 3, kitepin: 2, build: 6 },
    { commit: 'B', old: 5, kitepin: 1, build: 4 },
    { commit: 'C', old: 4, kitepin: 2, build: 7 },
    { commit: 'D', old: 6, kitepin: 3, build: 5 },
    { commit: 'E', old: 2, kitepin: 2, build: 8 }
  ]

  const mean = fn => runs.reduce((sum, run) => sum + fn(run), 0) / runs.length
  function measure(label, fn) {
    const before = mean(run => fn(run.old, run.build))
    const after = mean(run => fn(run.kitepin, run.build))
    return { label, before, after, drop: 100 * (before - after) / before }
  }

  const measures = {
    queue: measure('In queue', queue => queue),
    build: measure('Building', (_, build) => build),
    total: measure('Total wait', (queue, build) => queue + build)
  }

  function row(tableId, values) {
    const tr = byId(tableId).tBodies[0].insertRow()
    const th = document.createElement('th')
    th.scope = 'row'
    th.textContent = values[0]
    tr.append(th)
    for (const value of values.slice(1)) tr.insertCell().textContent = value
  }

  for (const run of runs) row('runs', [run.commit, run.old, run.kitepin, run.build])
  for (const m of Object.values(measures)) {
    row('means', [m.label, m.before, m.after, m.drop ? '−' + m.drop + '%' : '0%'])
  }

  const samples = {
    linkedin: {
      name: 'LinkedIn',
      hook: 'Where does the time go after you push a commit?',
      alternate: 'How long does your build spend waiting to start?',
      body: 'I timed the queue and the build separately. On the same machine, the build took just as long with either scheduler.',
      cta: 'See the timing for each commit.',
      tag: 'newsletter'
    },
    newsletter: {
      name: 'Newsletter',
      hook: 'What a shorter build queue buys you',
      alternate: 'This week I tried a different build scheduler',
      body: 'I replayed the same commits under both schedulers. The biggest difference came before the compiler even started.',
      cta: 'Compare the runs side by side.',
      tag: 'newsletter'
    }
  }
  const fields = { hook: 'hook', body: 'body-copy', cta: 'cta', tag: 'tag' }
  const labels = { claim: 'Shared claim', hook: 'Opening line', body: 'Body', cta: 'Call to action', tag: 'Link source' }
  const channels = Object.keys(samples)
  const channelButtons = [...byId('drafts').querySelectorAll('[data-channel]')]
  let book
  let active
  let approvedClaim

  function claim() {
    const metric = byId('metric').value
    const amount = byId('amount').value
    const valid = String(measures[metric].drop) === amount
    const timing = metric === 'queue' ? 'time in the queue' : 'wait from commit to result'
    const number = /^(0|[1-9][0-9]{0,2})$/.test(amount) && Number(amount) <= 100
    const line = 'Across five test builds, Kitepin CI cut the average ' + timing + ' by ' + (number ? amount : '…') + '%.'
    const key = JSON.stringify([runs, metric, amount, line])
    return { metric, number, line, key, valid, approved: valid && key === approvedClaim }
  }

  function snapshot(item) {
    return Object.freeze({ claim: claim().line, ...item.copy })
  }

  function changes(before, after, keys = Object.keys(labels)) {
    return keys.filter(key => before[key] !== after[key])
  }

  function status(channel) {
    const item = book[channel]
    const shared = claim()
    const copy = item.copy
    const current = snapshot(item)
    const dirty = changes(item.versions.at(-1), current).length > 0
    const version = item.versions.length + Number(dirty)
    const tagOK = copy.tag === channel
    const missing = ['hook', 'body', 'cta'].find(key => !copy[key].trim())
    const extra = ['hook', 'body', 'cta'].find(key => /[%％]|\bper\s*cent\b/i.test(copy[key]))
    const ready = shared.approved && tagOK && !missing && !extra
    const approved = ready && !dirty && item.approval === version
    let label
    let note
    if (!shared.approved) {
      label = 'Check claim'
      note = 'Approve the shared claim above before signing off on this draft.'
    } else if (missing) {
      label = 'Missing copy'
      note = 'Fill in the ' + labels[missing].toLowerCase() + ' before approving this draft.'
    } else if (extra) {
      label = 'Check copy'
      note = 'Keep percentages in the shared claim. Check the ' + labels[extra].toLowerCase() + '.'
    } else if (!tagOK) {
      label = 'Fix link'
      note = 'Fix the link source so clicks count toward ' + (channel === 'newsletter' ? 'the newsletter' : 'LinkedIn') + '.'
    } else if (approved) {
      label = 'Approved'
      note = 'You approved ' + samples[channel].name + ' v' + version + '. Editing this copy will reopen it for review.'
    } else {
      label = 'Review'
      note = item.reviewed.size
        ? 'This draft was edited after approval. Read it again before signing off.'
        : 'The checks passed. Does the whole draft match the build log?'
    }
    return { current, dirty, tagOK, version, label, note, ready, approved, missing, extra }
  }

  function showClaim() {
    const shared = claim()
    const m = measures[shared.metric]
    const explanation = m.before + ' to ' + m.after + ' minutes is a ' + m.drop + '% drop.'
    const other = shared.metric === 'queue'
      ? ' The total wait fell by ' + measures.total.drop + '%.'
      : ' Only the queue fell by ' + measures.queue.drop + '%.'
    write('claim-line', shared.line)
    const reopened = channels.some(key => book[key].reviewed.size)
    let message = explanation + (shared.valid ? ' This line goes into both drafts.' : other)
    if (!shared.number) message = 'Enter a whole number between 0 and 100. ' + explanation
    if (reopened) message += ' Both drafts need another review.'
    if (shared.approved) message = 'Approved for both drafts. A change here reopens both reviews.'
    write('claim-status', message)
    byId('claim-status').classList.toggle('warning', !shared.valid)
    byId('amount').setAttribute('aria-invalid', String(!shared.valid))
    byId('fix-claim').hidden = shared.valid
    write('fix-claim', 'Use ' + m.drop + '%')
    byId('approve-claim').disabled = !shared.valid || shared.approved
    write('approve-claim', shared.approved ? 'Claim approved' : 'Approve claim')
  }

  function showHistory(item, view) {
    const select = byId('baseline')
    const last = item.versions.length
    const baseline = item.baseline || (view.dirty ? last : Math.max(1, last - 1))
    const earlier = item.versions[baseline - 1]
    if (select.options.length !== last) {
      select.replaceChildren()
      for (let index = last; index > 0; index--) {
        const option = document.createElement('option')
        option.value = String(index)
        select.append(option)
      }
    }
    for (const option of select.options) {
      const number = Number(option.value)
      const current = view.approved && view.version === number
      const label = current ? 'approved' : item.reviewed.has(number) ? 'previously approved' : 'saved'
      option.textContent = 'v' + number + ' · ' + label
    }
    select.value = String(baseline)

    const keys = changes(earlier, view.current)
    const own = changes(earlier, view.current, Object.keys(fields))
    const title = 'v' + baseline + ' to v' + view.version
    const count = keys.length === 1 ? '1 change' : keys.length + ' changes'
    write('history-title', last === 1 && !view.dirty ? 'Version history · v1' : 'Compare ' + title + ' · ' + count)
    byId('restore').disabled = !own.length
    write('history-note', own.length
      ? 'Restoring saves your edits first. The restored draft keeps the current shared claim and needs a new review.'
      : 'The shared claim is set above. Only the opening, body, call to action and link source can be restored here.')
    const diff = byId('diff')
    diff.replaceChildren()
    if (!keys.length) diff.textContent = 'No differences from v' + baseline + '.'
    for (const key of keys) {
      const group = document.createElement('div')
      const heading = document.createElement('h4')
      heading.textContent = key === 'hook' ? byId('hook-label').textContent : labels[key]
      const before = document.createElement('del')
      before.textContent = 'v' + baseline + '   ' + (earlier[key] || '(empty)')
      const after = document.createElement('ins')
      after.textContent = 'v' + view.version + '   ' + (view.current[key] || '(empty)')
      group.append(heading, before, after)
      diff.append(group)
    }
  }

  function render() {
    showClaim()
    const views = Object.fromEntries(channels.map(key => [key, status(key)]))
    const approved = channels.filter(key => views[key].approved).length
    write('progress', approved + ' of ' + channels.length + ' drafts approved')
    for (const btn of channelButtons) {
      const key = btn.dataset.channel
      btn.setAttribute('aria-pressed', String(active === key))
      write(key + '-state', views[key].label)
    }
    const item = book[active]
    const view = views[active]
    const { current: draft } = view
    const isPost = active === 'linkedin'
    const name = samples[active].name
    const other = channels.find(key => key !== active)
    write('hook-label', isPost ? 'Opening line' : 'Subject line')
    const part = isPost ? 'opening' : 'subject'
    write('alt-hook', (item.previousHook === null ? 'Try another ' : 'Undo ') + part)
    for (const [key, id] of Object.entries(fields)) {
      const field = byId(id)
      if (field.value !== draft[key]) field.value = draft[key]
      const invalid = key === 'tag' ? !view.tagOK : key === view.missing || key === view.extra
      field.setAttribute('aria-invalid', String(invalid))
    }

    byId('fix-tag').hidden = view.tagOK
    byId('fix-tag').classList.toggle('primary-action', claim().approved)
    const misplaced = channels.find(key => draft.tag === key)
    const tagNote = !view.tagOK && misplaced
      ? 'This would credit ' + (misplaced === 'newsletter' ? 'the newsletter' : 'LinkedIn') + ' for these clicks.'
      : 'Use “' + active + '” to group clicks from this draft.'
    write('tag-note', tagNote)
    byId('tag-note').classList.toggle('warning', !view.tagOK)
    write('preview-title', name + ' preview · v' + view.version + (view.dirty ? ' · unsaved' : ''))
    for (const key of ['hook', 'body', 'claim', 'cta']) write('peek-' + key, draft[key])
    byId('first-comment').hidden = !isPost
    const params = new URLSearchParams({ utm_source: draft.tag, utm_medium: isPost ? 'social' : 'email', utm_campaign: 'build-queue' })
    write('link', 'kitepin.example/runs?' + params)
    const done = approved === channels.length
    byId('edit-claim').hidden = claim().approved && !done
    write('verdict', done ? 'Both versions are approved in this tab. Try changing one opening, then the shared claim.' : view.note)
    byId('verdict').classList.toggle('warning', !view.ready)
    byId('save-draft').hidden = !view.dirty
    write('save-draft', 'Save v' + view.version)
    byId('approve-draft').disabled = !view.ready || view.approved
    const action = view.approved ? 'Approved' : view.dirty && view.ready ? 'Save and approve' : 'Approve'
    write('approve-draft', action + ' v' + view.version)
    byId('next-draft').hidden = !view.approved || done
    write('next-draft', 'Review ' + samples[other].name)
    showHistory(item, view)
  }

  function reset() {
    approvedClaim = null
    active = channels[0]
    byId('metric').value = 'total'
    byId('amount').value = String(measures.queue.drop)
    byId('versions').open = false
    byId('run-log').open = false
    book = {}
    for (const key of channels) {
      const { hook, body, cta, tag } = samples[key]
      const item = { copy: { hook, body, cta, tag }, versions: [], reviewed: new Set(), approval: null, previousHook: null, baseline: null }
      item.versions.push(snapshot(item))
      book[key] = item
    }
    render()
  }

  function reviseClaim() {
    approvedClaim = null
    for (const channel of channels) book[channel].approval = null
    render()
  }

  function edit(key, value) {
    const item = book[active]
    if (item.copy[key] === value) return
    item.copy[key] = value
    item.approval = null
    render()
  }

  function save() {
    const item = book[active]
    const view = status(active)
    if (view.dirty) {
      item.versions.push(view.current)
      item.approval = null
      item.baseline = null
    }
  }

  function switchTo(channel) {
    active = channel
    render()
  }

  byId('reset').onclick = reset
  byId('amount').oninput = reviseClaim
  byId('metric').onchange = reviseClaim
  byId('fix-claim').onclick = () => {
    byId('amount').value = String(measures[claim().metric].drop)
    reviseClaim()
    byId('approve-claim').focus()
  }
  byId('approve-claim').onclick = () => {
    const shared = claim()
    if (!shared.valid || shared.approved) return
    approvedClaim = shared.key
    render()
    byId('draft-title').focus()
  }
  for (const btn of channelButtons) btn.onclick = () => switchTo(btn.dataset.channel)
  for (const [key, id] of Object.entries(fields)) {
    byId(id).oninput = event => {
      if (key === 'hook') book[active].previousHook = null
      edit(key, event.target.value)
    }
  }
  byId('alt-hook').onclick = () => {
    const item = book[active]
    const sample = samples[active]
    if (item.previousHook !== null) {
      const original = item.previousHook
      item.previousHook = null
      edit('hook', original)
    } else {
      item.previousHook = item.copy.hook
      edit('hook', item.copy.hook === sample.alternate ? sample.hook : sample.alternate)
    }
  }
  byId('fix-tag').onclick = () => {
    edit('tag', active)
    byId('tag').focus()
  }
  byId('save-draft').onclick = () => {
    save()
    render()
    byId('history-title').focus()
  }
  byId('approve-draft').onclick = () => {
    const view = status(active)
    if (!view.ready || view.approved) return
    save()
    const item = book[active]
    item.approval = item.versions.length
    item.reviewed.add(item.approval)
    item.previousHook = null
    render()
    byId(byId('next-draft').hidden ? 'history-title' : 'next-draft').focus()
  }
  byId('next-draft').onclick = () => {
    switchTo(channels.find(key => key !== active))
    byId('draft-title').focus()
  }
  byId('baseline').onchange = event => {
    book[active].baseline = Number(event.target.value)
    render()
  }
  byId('restore').onclick = () => {
    const item = book[active]
    const from = item.versions[Number(byId('baseline').value) - 1]
    if (!changes(item.copy, from, Object.keys(fields)).length) return
    save()
    for (const key of Object.keys(fields)) item.copy[key] = from[key]
    item.previousHook = null
    item.approval = null
    item.baseline = null
    render()
    byId('draft-title').focus()
  }

  reset()
  byId('studio').hidden = false
})()
