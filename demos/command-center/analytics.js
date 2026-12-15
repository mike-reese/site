(() => {
  'use strict'

  const cc = window.cc
  const esc = cc.esc
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format
  const money = n => '$' + number(n)
  const pct = n => number(n) + '%'
  const pad = n => String(n).padStart(2, '0')
  const ratio = (part, total) => total ? 100 * part / total : 0
  const count = (n, one, many = one + 's') => number(n) + ' ' + (n === 1 ? one : many)
  const inWeek = (day, end) => day != null && day > end - 7 && day <= end
  const groupNames = {
    operations: 'Operations', acquisition: 'Acquisition', sales: 'Sales', outputs: 'Business Outputs'
  }
  const measures = {
    human: ['operations', 'Human GTM Capacity Utilization', 'Minutes logged on completed tasks as a share of the weekly time budget.'],
    agent: ['operations', 'Agent Capacity Utilization', 'Tokens used by finished agent jobs as a share of the weekly token budget.'],
    completed: ['operations', 'Tasks Completed', 'Tasks count in the week they close, even if the work began earlier.'],
    runs: ['operations', 'Agent Jobs Finished', 'A job counts once its result comes back, even if it still needs review.'],
    attempts: ['acquisition', 'Outbound Attempts', 'Every cold message counts, including follow-ups. Answers to incoming requests stay separate.'],
    people: ['acquisition', 'People Reached', 'Each person counts once per channel and once overall. One person can appear in both channels.'],
    replies: ['acquisition', 'People Who Replied', 'Each person counts once. Their first confirmed reply goes to the last cold message sent to them that week, even if they replied elsewhere.'],
    waiting: ['acquisition', 'People Yet to Reply', 'People contacted this week with no confirmed reply by week end, grouped by the last channel used.'],
    conversation: ['sales', 'New Conversations', 'The first two-way exchange at an account counts once, whether they wrote first or we did.'],
    qualified: ['sales', 'Accounts Qualified', 'A buyer agreed to try the product on a specific workload.'],
    offer: ['sales', 'Trials Offered', 'An offer leaves the account at Qualified until the credits arrive.'],
    issued: ['sales', 'Trials Issued', 'The buyer received credits. The account moves to Evaluating.'],
    pricing: ['sales', 'Pricing Booked', 'The buyer completed a trial and booked a pricing call.'],
    negotiating: ['sales', 'Negotiations Started', 'The buyer confirmed a budget. Payment is still outstanding at this step.'],
    paid: ['outputs', 'New Paying Customers', 'A buyer becomes a customer when the first invoice is paid.'],
    cash: ['outputs', 'First Payments', 'The sum of first invoices paid in this demo week, in US dollars.']
  }
  const measureKeys = Object.keys(measures)
  const channels = ['All', 'Email', 'LinkedIn']
  const rank = ['identified', 'contacted', 'received', 'engaged', 'conversation', 'discovery_booked', 'qualified', 'trial', 'pricing', 'negotiating', 'customer']
  const standard = [
    { id: 'cover', title: 'Title cover' },
    { id: 'wheel', title: 'GTM Flywheel' },
    { id: 'outputs', title: 'Business Outputs', keys: ['paid', 'cash'] },
    { id: 'pipeline', title: 'GTM Pipeline Overview' },
    { id: 'acquisition', title: 'Discovery & Acquisition', keys: ['attempts', 'replies'] },
    { id: 'evaluation', title: 'Qualification & Evaluation', keys: ['offer', 'issued'] },
    { id: 'close', title: 'Commit & Close', keys: ['pricing', 'negotiating'] },
    { id: 'capacity', title: 'Operating Capacity & Activity', keys: ['human', 'agent'] }
  ]

  const initialState = () => ({
    tab: 'explore', section: 'all', channel: 'All', grain: 'week',
    deck: standard.slice(), slide: 'cover', compact: false, sequence: 0
  })
  let ui = initialState()
  cc.resetAnalytics = () => { ui = initialState() }

  function funnel(accounts, end) {
    const rows = rank.slice(0, -1).map(stage => {
      const open = accounts.filter(a => a.stage === stage)
      const moved = accounts.flatMap(a => {
        const event = a.history.find(e => inWeek(e.day, end) && e.before === stage &&
          rank.indexOf(e.stage) > rank.indexOf(stage))
        return event ? [event] : []
      })
      const pool = open.length + moved.length
      return { stage, open, moved, pool, rate: pool ? ratio(moved.length, pool) : null }
    })
    const eligible = rows.filter(row => row.stage !== 'identified' && row.open.length)
    const floor = eligible.some(row => row.open.length >= 10) ? 10 : 1
    const bottleneck = eligible.filter(row => row.open.length >= floor)
      .sort((a, b) => a.rate - b.rate || b.open.length - a.open.length)[0]
    return { stages: rows, bottleneck, floor }
  }

  function report(end) {
    const { accounts, totals, tasks, jobs, work } = cc.snapshot(end)
    const events = accounts.flatMap(a => a.history.filter(e => inWeek(e.day, end)))
    const closed = tasks.filter(t => inWeek(t.closed, end))
    const finished = jobs.filter(j => inWeek(j.finished, end))
    const active = jobs.filter(j => ['Queued', 'Running', 'Review'].includes(j.status))
    const byKind = kind => events.filter(e => e.kind === kind)
    const paid = byKind('paid')
    const rows = {
      human: closed, completed: closed, agent: finished, runs: finished,
      conversation: byKind('reply').filter(e => e.before !== e.stage),
      qualified: byKind('qualified'), offer: byKind('offer'), issued: byKind('issued'),
      pricing: byKind('pricing'), negotiating: byKind('negotiating'), paid, cash: paid
    }
    return { end, accounts, totals, work, rows, active, ...funnel(accounts, end) }
  }

  const recordDay = row => row.closed ?? row.finished ?? row.day
  const format = (key, n) => key === 'human' || key === 'agent' ? pct(n) : key === 'cash' ? money(n) : number(n)
  const sum = (rows, field) => rows.reduce((n, row) => n + row[field], 0)
  const records = (week, key, channel) => week.rows[key] || week.totals[channel][key]

  function measure(week, key, channel = 'All', day) {
    const rows = records(week, key, channel)
    const sample = day == null ? rows : rows.filter(row => recordDay(row) === day)
    if (key === 'human') return ratio(sum(sample, 'minutes'), week.work.available)
    if (key === 'agent') return ratio(sum(sample, 'tokens'), week.work.quota)
    if (key === 'cash') return sum(sample, 'amount')
    return sample.length
  }

  function comparison(weeks, key, channel) {
    const now = measure(weeks.at(-1), key, channel)
    if (weeks.length === 1) return 'First week'
    const prior = measure(weeks.at(-2), key, channel)
    const delta = now - prior
    const difference = Math.abs(delta) < .05 ? 'No change'
      : (delta < 0 ? '−' : '+') + (key === 'human' || key === 'agent'
        ? number(Math.abs(delta)) + ' pts' : format(key, Math.abs(delta)))
    return difference + ' vs ' + cc.week(weeks.at(-2).end)
  }

  function series(weeks, key, channel, daily) {
    const week = weeks.at(-1)
    return daily ? Array.from({ length: 7 }, (_, i) => ({
      label: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][i],
      value: measure(week, key, channel, week.end - 6 + i)
    })) : weeks.map(w => ({ label: cc.week(w.end), value: measure(w, key, channel) }))
  }

  function trend(weeks, key, channel, daily) {
    const points = series(weeks, key, channel, daily)
    const max = Math.max(1, ...points.map(p => p.value))
    const step = 10 ** Math.floor(Math.log10(max))
    const top = key === 'human' || key === 'agent' ? Math.max(100, Math.ceil(max / 25) * 25)
      : Math.ceil(max / step) * step
    const x = i => points.length === 1 ? 50 : 10 + 80 * i / (points.length - 1)
    const y = p => 100 - 100 * p.value / top
    const labels = points.map(p => p.label + ' ' + format(key, p.value)).join(', ')
    const ticks = points.every(p => p.value === 0) ? [0] : [0, .5, 1].filter(t => t !== .5 || top % 2 === 0)
    return `<span class="an-plot" role="img" aria-label="${labels}">
      ${ticks.map(t => `<span class="an-axis" style="bottom:${100 * t}%">${format(key, top * t)}</span>`).join('')}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points="${points.map((p, i) => x(i) + ',' + y(p)).join(' ')}" vector-effect="non-scaling-stroke"/>
      </svg>
      ${points.map((p, i) => `<span class="an-point" style="left:${x(i)}%;top:${y(p)}%">
        <span>${format(key, p.value)}</span></span><span class="an-tick" style="left:${x(i)}%">${p.label}</span>`).join('')}
    </span>`
  }

  function chart(weeks, key, channel = 'All', daily = false) {
    const week = weeks.at(-1)
    const { work } = week
    const [group, title] = measures[key]
    const value = format(key, measure(week, key, channel))
    const detail = key === 'human' ? `${number(work.minutes)} / ${number(work.available)} min`
      : key === 'agent' ? `${number(work.tokens)} / ${number(work.quota)} tokens`
        : channel === 'All' ? 'All channels' : channel
    const scope = group === 'acquisition' || key === 'human' || key === 'agent' ? detail : cc.range(week.end)
    return `<button type="button" class="an-chart" data-an-trace="${key}" data-channel="${channel}" data-grain="${daily ? 'day' : 'week'}">
      <span class="an-split cc-label"><span>${groupNames[group]}</span><span>${scope}</span></span>
      <strong class="an-chart-name">${title}</strong>
      ${daily || !cc.dual ? trend(weeks, key, channel, daily) : cc.dual(series(weeks,key,channel,false),title,key,channel)}
      <span class="an-chart-foot">
        <span><span class="cc-label">${cc.week(week.end)}</span> <b>${value}</b></span>
        <span>${comparison(weeks, key, channel)}</span><span>Trace →</span>
      </span>
    </button>`
  }

  function jobStatus(jobs) {
    if (!jobs.length) return ''
    const states = ['Queued', 'Running', 'Review'].flatMap(status => {
      const total = jobs.filter(j => j.status === status).length
      return total ? [total + ' ' + (status === 'Review' ? 'in review' : status.toLowerCase())] : []
    })
    return `<button type="button" class="an-live-jobs" data-an-ops="jobs" data-name="${esc(jobs[0].name)}">Agent jobs · ${states.join(' · ')} →</button>`
  }

  function summary(week) {
    return `<div class="an-summary" role="group" aria-label="Weekly totals">${[
      ['completed', 'task done', 'tasks done'], ['runs', 'agent run', 'agent runs'],
      ['issued', 'trial issued', 'trials issued'], ['paid', 'new customer', 'new customers']
    ].map(([key, one, many]) => `<button type="button" data-an-trace="${key}">${count(measure(week, key), one, many)}</button>`).join('')}
      <button type="button" data-an-trace="cash">${money(measure(week, 'cash'))} paid</button>
      ${jobStatus(week.active)}</div>`
  }

  function explore(weeks) {
    const keysIn = section => measureKeys.filter(key => section === 'all' || measures[key][0] === section)
    const visible = keysIn(ui.section)
    return `<div class="an-tools an-split">
      <div class="cc-row an-pills" role="group" aria-label="Metric sections">
        ${Object.entries({ all: 'All', ...groupNames }).map(([id, label]) =>
          `<button type="button" data-an-section="${id}" aria-pressed="${ui.section === id}">${label} (${keysIn(id).length})</button>`).join('')}
      </div>
      <div class="cc-row">
        <label><span class="cc-label">Outreach channel</span>
          <select data-an-channel>${channels.map(c => `<option value="${c}"${ui.channel === c ? ' selected' : ''}>${c === 'All' ? 'All channels' : c}</option>`).join('')}</select>
        </label>
        <label><span class="cc-label">Chart window</span>
          <select data-an-grain><option value="week">Trailing 6w / 12m</option><option value="day"${ui.grain === 'day' ? ' selected' : ''}>Day by day</option></select>
        </label>
      </div>
    </div>
    ${ui.grain === 'day' ? '<p class="an-hint">Points show activity on each day. Capacity uses the full week’s budget. The totals below each chart cover the whole week.</p>' : ''}
    <div class="an-charts ${ui.grain === 'day' ? 'an-daily' : ''}">${visible.map(k => chart(weeks, k, ui.channel, ui.grain === 'day')).join('')}</div>`
  }

  const fraction = row => row.pool ? row.moved.length + '/' + row.pool : '–'
  const rate = row => row.pool ? pct(row.rate) : '–'
  const stageTitle = stage => {
    const lane = ['received', 'engaged'].includes(stage) ? ''
      : ['identified', 'contacted'].includes(stage) ? 'Outbound · ' : ''
    return lane + cc.stages[stage]
  }

  function constraint(week) {
    const { bottleneck: row, floor } = week
    if (!row) return '<p>No open stage after Identified has a backlog this week.</p>'
    return `<div class="an-constraint">
      <p class="cc-label">${floor === 1 ? 'Small sample' : 'Stage bottleneck'}</p>
      <strong>${stageTitle(row.stage)}</strong>
      <p>${row.moved.length} of ${row.pool} moved forward. ${row.open.length} still open.</p>
      <p class="an-hint">${floor === 1 ? 'No eligible stage has 10 open accounts. The review falls back to stages with at least one.' : 'Only stages with 10 or more open accounts qualify this week.'}
        The review flags the lowest forward rate after Identified. The larger backlog breaks a tie.</p>
      <button type="button" data-an-stage="${row.stage}">See ${count(row.pool, 'account')} →</button>
    </div>`
  }

  function pipeline(week) {
    return `<div class="an-ledger">
      <div class="an-stage-line cc-label"><span>Stage</span><span>Open</span><span>Moved / pool</span><span>Rate</span></div>
      ${week.stages.map(row => `<button type="button" data-an-stage="${row.stage}" class="an-stage-line${week.bottleneck === row ? ' an-low' : ''}"
        aria-label="${stageTitle(row.stage)}, ${row.open.length} open, ${row.pool ? row.moved.length + ' of ' + row.pool + ' advanced, ' + rate(row) : 'empty'}${week.bottleneck === row ? ', lowest eligible rate' : ''}">
        <span>${cc.stages[row.stage]}</span><span>${row.open.length}</span><span>${fraction(row)}</span><span style="--rate:${row.rate ?? 0}%">${rate(row)}</span>
      </button>`).join('')}
      <p class="an-hint">The pool includes accounts still open at week end, those that advanced and those that exited. Earlier backlog counts. No accounts exit in this demo.</p>
    </div>`
  }

  function channelsTable(week) {
    const keys = ['attempts', 'people', 'replies', 'waiting']
    return `<table class="an-channels">
      <thead><tr><th scope="col">Outreach</th>${channels.map(ch => `<th scope="col">${ch}</th>`).join('')}</tr></thead>
      <tbody>${keys.map((key, i) => `<tr><th scope="row">${['Attempts', 'People', 'Replied', 'Waiting'][i]}</th>${channels.map(channel => {
        const n = measure(week, key, channel)
        return `<td><button type="button" data-an-trace="${key}" data-channel="${channel}"
          aria-label="${channel} · ${measures[key][1]} · ${n}">${n}</button></td>`
      }).join('')}</tr>`).join('')}</tbody>
    </table>
    <p class="an-hint">A person reached twice counts once overall. Their first reply goes to the last cold message before it that week.</p>`
  }

  function dashboard(weeks) {
    const week = weeks.at(-1)
    const prior = weeks.at(-2)
    return `<div class="an-panels">
      <section class="cc-panel">
        <h3>Forward rate by stage</h3>
        ${pipeline(week)}
        ${constraint(week)}
      </section>
      <div class="an-stack">
        <section class="cc-panel">
          <h3>Outbound by channel</h3>
          ${channelsTable(week)}
        </section>
        <section class="cc-panel">
          <h3>Week in review</h3>
          <div class="an-compare cc-label"><span>Metric</span><span>${prior ? cc.week(prior.end) : 'Prior'}</span><span>${cc.week(week.end)}</span></div>
          ${['completed', 'runs', 'conversation', 'issued', 'paid', 'cash'].map(key => `<button type="button" class="an-compare" data-an-trace="${key}">
            <span>${measures[key][1]}</span><span>${prior ? format(key, measure(prior, key)) : '–'}</span><span>${format(key, measure(week, key))}</span>
          </button>`).join('')}
        </section>
      </div>
    </div>`
  }

  function entry(row, note = '') {
    const subtitle = row.title ? [row.id, row.provider, row.title, row.status].filter(Boolean).join(' · ')
      : [row.person, row.channel, row.label].filter(Boolean).join(' · ')
    const work = row.closed != null ? number(row.minutes) + ' min' : row.finished != null ? number(row.tokens) + ' tokens' : ''
    const credit = row.credit ? `Credited to ${row.credit.channel} on ${cc.date(row.credit.day)}.` : ''
    const path = row.before && row.before !== row.stage ? cc.stages[row.before] + ' → ' + cc.stages[row.stage] : ''
    const detail = [work, path, note, credit, row.reason].filter(Boolean).join(' · ')
    return `<button type="button" class="an-entry" data-an-crm="${esc(row.name)}">
      <span class="an-split"><strong>${esc(row.name)}</strong><span class="cc-label">${cc.date(recordDay(row))} · CRM →</span></span>
      <span>${esc(subtitle)}</span>
      ${row.text ? `<span class="an-hint">${esc(row.text)}</span>` : ''}
      ${detail ? `<span class="an-credit">${esc(detail)}</span>` : ''}
    </button>`
  }

  function inspect(weeks, trigger) {
    const week = weeks.at(-1)
    const { anTrace: key, anStage, anAccount, channel = 'All' } = trigger
    if (anStage) {
      const row = week.stages.find(r => r.stage === anStage)
      const prior = weeks.at(-2)?.stages.find(r => r.stage === anStage)
      const detail = row.pool ? `${fraction(row)} advanced (${rate(row)}). ${row.open.length} still open.` : 'No accounts in this pool.'
      return {
        title: stageTitle(row.stage),
        detail: detail + (prior ? ` In ${cc.week(weeks.at(-2).end)}, ${prior.pool ? fraction(prior) + ' advanced.' : 'the pool was empty.'}` : ''),
        entries: row.moved.map(e => entry(e, 'Advanced')).join('') + row.open.map(a => {
          const last = a.history.at(-1)
          const note = last.day <= week.end - 7 ? 'Still open from an earlier week' : 'Still open'
          return entry(last, note)
        }).join('')
      }
    }
    if (anAccount) {
      const account = week.accounts.find(a => a.name === anAccount)
      const history = account.history.filter(e => inWeek(e.day, week.end))
      const forBuyer = rows => rows.filter(row => row.name === anAccount)
      const tasks = forBuyer(week.rows.completed)
      const jobs = forBuyer(week.rows.runs)
      const hits = [['attempts', 'attempt'], ['people', 'person'], ['replies', 'reply'], ['waiting', 'waiting']]
        .map(([key, singular]) => count(forBuyer(week.totals.All[key]).length, singular, key))
      const work = `<div class="an-buyer-work">
        <span>${count(tasks.length, 'task done', 'tasks done')} · ${number(sum(tasks, 'minutes'))} min</span>
        <span>${count(jobs.length, 'agent run')} · ${number(sum(jobs, 'tokens'))} tokens</span>
        ${jobStatus(forBuyer(week.active))}
      </div>`
      return {
        title: account.name + ' · ' + cc.stages[account.stage],
        detail: account.inbound ? 'This buyer reached out first. Their messages stay out of cold outreach.' : 'Outbound · ' + hits.join(' · '),
        entries: work + (history.length ? history.slice().reverse().map(e => entry(e)).join('') :
          entry(account.history.at(-1), 'Last activity before this week'))
      }
    }
    const rows = records(week, key, channel).slice().sort((a, b) => recordDay(b) - recordDay(a))
    const { work } = week
    const note = key === 'human' ? `${number(work.minutes)} / ${number(work.available)} minutes. `
      : key === 'agent' ? `${number(work.tokens)} / ${number(work.quota)} tokens. ` : ''
    const ops = measures[key][0] === 'operations'
    const tab = key === 'human' || key === 'completed' ? 'tasks' : 'jobs'
    const values = series(weeks, key, channel, trigger.grain === 'day')
    const timeline = `<div class="an-values">${values.map(point =>
      `<span>${point.label} <b>${format(key, point.value)}</b></span>`).join('')}</div>`
    return {
      title: measures[key][1] + ' · ' + format(key, measure(week, key, channel)),
      detail: (channel !== 'All' ? channel + ' · ' : '') + note + measures[key][2],
      entries: timeline + (rows.length ? rows.map(row => entry(row, row.kind === 'paid' ? money(row.amount) + ' paid' : '')).join('')
        : '<p>No matching records this week.</p>') +
        (ops ? `<button type="button" class="primary" data-an-ops="${tab}">Open ${tab === 'tasks' ? 'daily tasks' : 'agent jobs'} →</button>` : '')
    }
  }

  function openTrace(container, weeks, trigger) {
    const modal = container.querySelector('#an-trace')
    const result = inspect(weeks, trigger)
    modal.setAttribute('aria-labelledby', 'an-trace-title')
    modal.setAttribute('aria-describedby', 'an-trace-detail')
    modal.innerHTML = `<div class="an-split"><span class="cc-label">${cc.week(cc.end)} · ${cc.range(cc.end)}</span>
      <button type="button" data-an-close>Close</button></div>
      <h3 id="an-trace-title">${esc(result.title)}</h3><p id="an-trace-detail">${esc(result.detail)}</p>
      <div class="an-records">${result.entries}</div>`
    if (modal.showModal) modal.showModal()
    else modal.open = true
    modal.scrollTop = 0
    modal.querySelector('[data-an-close]').focus()
  }

  const dateStamp = end => `${cc.week(end)} · ${cc.range(end)}, 2026 · Pacific`
  const original = (id, label) => `<a href="${esc(cc.story)}#${id}">${label} ↗</a>`

  function cover(week) {
    return `<div class="an-cover">
      <div>
        <p class="cc-label">Weekly Business Review</p>
        <h3>Subconscious GTM Business Unit WBR</h3>
        <p class="an-date">${dateStamp(week.end)}</p>
        <p>${count(week.accounts.filter(a => a.stage === 'customer').length, 'paying customer')} to date</p>
      </div>
      <div class="an-agenda">
        <p class="cc-label">Sections</p>
        ${ui.deck.slice(1).map((s, i) => `<button type="button" data-wbr-show="${s.id}">
          <span>${pad(i + 1)}</span>${esc(s.title)}<span aria-hidden="true">→</span></button>`).join('')}
      </div>
    </div>`
  }

  function slideBody(slide, weeks) {
    const week = weeks.at(-1)
    const { id, keys } = slide
    if (id === 'cover') return cover(week)
    if (id === 'wheel') {
      const question = week.accounts.flatMap(a => a.history).find(e =>
        inWeek(e.day, week.end) && (e.kind === 'received' || e.kind === 'reply') && e.text.includes('?'))
      return `<div class="an-two">
        <img class="an-wheel" src="${esc(cc.wheel)}" alt="Proof leads to informed buyers, calls and product usage. Objections and results lead to new proof. Reusing proof could lower costs and widen reach.">
        <div>
          <p class="cc-label">What should we test next?</p>
          ${question ? `<blockquote>“${esc(question.text)}”</blockquote>
            <button type="button" data-an-crm="${esc(question.name)}">${esc(question.name)} · ${cc.date(question.day)} →</button>` : ''}
          <p>A question from a call can become a test. Sharing the result gives the next buyer an answer before we meet. Their own trial tells us what to test next.</p>
          ${original('flywheel', 'Original week 49 flywheel')}
        </div>
      </div>`
    }
    if (id === 'pipeline') return `<div class="an-two">${pipeline(week)}
      <div>${constraint(week)}${original('bottleneck', 'Original week 49 chart and calculation')}</div></div>`
    let footer = ''
    if (id === 'outputs') {
      const buyers = week.rows.paid
      footer = buyers.length
        ? `<div class="cc-row">${buyers.map(e => `<button type="button" data-an-crm="${esc(e.name)}">${esc(e.name)} · ${money(e.amount)} →</button>`).join('')}</div>`
        : '<p>No first payment this week. A buyer becomes a customer when the first invoice is paid.</p>'
    } else if (id === 'acquisition') {
      footer = `<div class="cc-row">${['people', 'waiting'].map(k =>
        `<button type="button" data-an-trace="${k}">${measures[k][1]} · ${measure(week, k)} →</button>`).join('')}</div>
        <p>Credit follows the last cold message before the first confirmed reply that week.</p>`
    } else if (id === 'evaluation') {
      footer = '<p>A promise of credits leaves an account at Qualified. Only confirmed delivery moves it to Evaluating.</p>'
    } else if (id === 'close') {
      footer = '<p>A completed trial can lead to pricing and a budget discussion. First payment is a separate step.</p>'
    } else if (id === 'capacity') {
      footer = `<div class="cc-row"><button type="button" data-an-trace="completed">${count(week.work.completed, 'task completed', 'tasks completed')} →</button>
        <button type="button" data-an-trace="runs">${count(week.work.runs, 'agent run')} →</button>
        <span>${number(week.work.planned)} min of work left to do</span>
        ${jobStatus(week.active)}</div>`
    } else {
      footer = `<p>${measures[keys[0]][2]}</p>`
    }
    return `<div class="an-charts${keys.length === 1 ? ' an-solo' : ''}">${keys.map(key => chart(weeks, key)).join('')}</div>
      <div class="an-slide-note">${footer}</div>`
  }

  function makeSlide(slide, index, weeks) {
    const isCover = slide.id === 'cover'
    return `<section class="an-slide${slide.id === ui.slide ? ' an-active' : ''}" data-wbr-slide="${slide.id}" aria-label="${esc(slide.title)}">
      <div class="an-slide-head">
        <img src="${esc(cc.logo)}" alt="Subconscious" class="cc-logo">
        <span class="cc-label">${cc.week(cc.end)} · ${pad(index + 1)} / ${pad(ui.deck.length)}</span>
      </div>
      ${isCover ? '' : `<h3>${esc(slide.title)}</h3>`}
      ${slideBody(slide, weeks)}
      <div class="an-slide-foot cc-label"><span>Demo data · ${cc.end === cc.latest ? 'In progress' : 'Frozen week'}</span><span>${cc.range(cc.end)}, 2026</span></div>
    </section>`
  }

  function deck(weeks) {
    const position = ui.deck.findIndex(s => s.id === ui.slide)
    return `<div class="an-split an-deck-head">
      <div><p class="cc-label">${cc.end === cc.latest ? 'In progress' : 'Frozen week'} · ${dateStamp(cc.end)}</p><h2>Weekly Business Review</h2></div>
      <div class="cc-row">
        <button type="button" data-wbr-edit>Edit WBR Layout</button>
        <button type="button" data-wbr-print class="primary">Print / Save PDF</button>
      </div>
    </div>
    <div class="an-deck-controls">
      <button type="button" data-wbr-prev${position === 0 ? ' disabled' : ''}>← Previous</button>
      <select data-wbr-jump aria-label="Jump to WBR slide">
        ${ui.deck.map(({ id, title }, i) => `<option value="${id}"${id === ui.slide ? ' selected' : ''}>${pad(i + 1)} / ${pad(ui.deck.length)} · ${esc(title)}</option>`).join('')}
      </select>
      <button type="button" data-wbr-next${position + 1 === ui.deck.length ? ' disabled' : ''}>Next →</button>
    </div>
    <div class="an-deck">${ui.deck.map((slide, i) => makeSlide(slide, i, weeks)).join('')}</div>
    <span class="an-announcement" role="status"></span>`
  }

  function builder(weeks) {
    const charts = ui.deck.reduce((n, s) => n + (s.keys?.length || 0), 0)
    const missing = standard.filter(slide => !ui.deck.some(s => s.id === slide.id))
    const unchanged = ui.deck.length === standard.length && ui.deck.every((s, i) => s === standard[i])
    const slideControl = (id, title, action, label, symbol, disabled) =>
      `<button type="button" data-wbr-${action}="${id}" aria-label="${label} ${esc(title)}"${disabled ? ' disabled' : ''}>${symbol}</button>`
    return `<section class="cc-panel an-split an-build-tools">
      <div><span class="cc-label">WBR Layout</span><h3>Subconscious GTM Business Unit WBR</h3>
        <p>${count(ui.deck.length, 'page')} · ${count(charts, 'chart')} · Edits last until reset or reload.</p>
      </div>
      <div class="cc-row">
        <button type="button" data-wbr-live aria-pressed="${!ui.compact}">Live Preview</button>
        <button type="button" data-wbr-compact aria-pressed="${ui.compact}">Compact Outline</button>
        <button type="button" data-wbr-reset${unchanged ? ' disabled' : ''}>Reset to Default</button>
      </div>
    </section>
    <div class="an-build">
      <aside class="cc-panel">
        ${missing.length ? `<p class="cc-label">Restore a section</p>
          ${missing.map(s => `<button type="button" data-wbr-restore="${s.id}">+ ${esc(s.title)}</button>`).join('')}` : ''}
        <p class="cc-label">Insert a chart slide</p>
        <p>Choose a metric to add a page at the end of the review.</p>
        <details open><summary>Metrics palette (${measureKeys.length})</summary>
          <div class="an-palette">${measureKeys.map(key =>
            `<button type="button" data-wbr-add="${key}" aria-label="Add ${measures[key][1]}">${measures[key][1]} <span aria-hidden="true">+</span></button>`).join('')}</div>
        </details>
      </aside>
      <div class="an-stack">
        ${ui.deck.map((s, i) => `<div class="an-page" data-wbr-page="${s.id}">
          <div class="an-split">
            <strong><span class="cc-label">${pad(i + 1)} / ${pad(ui.deck.length)}</span> ${esc(s.title)}</strong>
            <div class="cc-row">
              <button type="button" data-wbr-show="${s.id}" aria-label="View ${esc(s.title)}">View</button>
              ${i === 0 ? '' : slideControl(s.id, s.title, 'up', 'Move up', '↑', i === 1)
                + slideControl(s.id, s.title, 'down', 'Move down', '↓', i === ui.deck.length - 1)
                + slideControl(s.id, s.title, 'remove', 'Remove', '×', ui.deck.length === 2)}
            </div>
          </div>
          ${ui.compact ? '' : makeSlide(s, i, weeks)}
        </div>`).join('')}
      </div>
    </div>`
  }

  function analytics(weeks) {
    const week = weeks.at(-1)
    const selected = week.accounts.find(a => a.name === cc.selected)
    return `<div class="an-split">
      <div><p class="cc-label">Command Center · Exploratory Analytics</p><h2>GTM Analytics</h2></div>
      <div class="cc-row">
        ${selected ? `<button type="button" data-an-account="${esc(selected.name)}">Trace ${esc(selected.name)}</button>` : ''}
        <button type="button" class="primary" data-wbr-open>Open WBR Deck</button>
      </div>
    </div>
    <div class="an-split an-meta">
      <span>${cc.week(cc.end)} · ${measureKeys.length} ${cc.end === cc.latest ? 'live' : 'frozen'} demo metrics</span>
      ${summary(week)}
    </div>
    <nav class="an-tabs" aria-label="Analytics views">${Object.entries({
      explore: 'Explore Metrics', dashboard: 'Dashboards', builder: 'WBR Layout Builder'
    }).map(([key, title]) => `<button type="button" data-an-tab="${key}" aria-pressed="${ui.tab === key}">${title}</button>`).join('')}</nav>
    ${ui.tab === 'explore' ? explore(weeks) : ui.tab === 'dashboard' ? dashboard(weeks) : builder(weeks)}`
  }

  function mount(root, wbr) {
    const weeks = cc.weeks.filter(end => end <= cc.end).map(report)
    root.innerHTML = `<section class="cc-analytics${wbr ? ' cc-wbr' : ''}">
      ${wbr ? deck(weeks) : analytics(weeks)}
      <dialog id="an-trace"></dialog>
    </section>`
    const container = root.firstElementChild
    const modal = container.querySelector('#an-trace')
    for (const button of container.querySelectorAll('[data-an-trace], [data-an-account], [data-an-stage]')) {
      button.setAttribute('aria-haspopup', 'dialog')
    }

    function redraw(selector) {
      mount(root, wbr)
      const element = root.querySelector(selector)
      if (element) {
        element.focus({ preventScroll: true })
        element.scrollIntoView?.({ block: 'nearest' })
      }
    }

    function goToSlide(id, from) {
      ui.slide = id
      if (!wbr) return cc.go('wbr')
      const position = ui.deck.findIndex(s => s.id === id)
      const jump = container.querySelector('[data-wbr-jump]')
      jump.value = id
      container.querySelector('.an-active').classList.remove('an-active')
      container.querySelector(`[data-wbr-slide="${id}"]`).classList.add('an-active')
      container.querySelector('[data-wbr-prev]').disabled = position === 0
      container.querySelector('[data-wbr-next]').disabled = position === ui.deck.length - 1
      container.querySelector('.an-announcement').textContent = jump.options[position].textContent
      const source = from && container.querySelector(from)
      const control = source && !source.disabled ? source : jump
      control.focus({ preventScroll: true })
      control.scrollIntoView?.({ block: 'nearest' })
    }

    function step(by) {
      const i = ui.deck.findIndex(s => s.id === ui.slide)
      if (ui.deck[i + by]) goToSlide(ui.deck[i + by].id, by > 0 ? '[data-wbr-next]' : '[data-wbr-prev]')
    }

    function edit(d) {
      let id
      if ('wbrReset' in d) {
        ui.deck = standard.slice()
        ui.slide = 'cover'
        return redraw(ui.compact ? '[data-wbr-compact]' : '[data-wbr-live]')
      }
      if ('wbrCompact' in d || 'wbrLive' in d) {
        ui.compact = 'wbrCompact' in d
        return redraw(ui.compact ? '[data-wbr-compact]' : '[data-wbr-live]')
      }
      if (d.wbrAdd) {
        id = 'chart-' + ++ui.sequence
        ui.deck.push({ id, title: measures[d.wbrAdd][1], keys: [d.wbrAdd] })
      } else if (d.wbrRestore) {
        id = d.wbrRestore
        ui.deck.push(standard.find(s => s.id === id))
      } else {
        id = d.wbrUp || d.wbrDown || d.wbrRemove
        const i = ui.deck.findIndex(s => s.id === id)
        if (d.wbrRemove) {
          ui.deck.splice(i, 1)
          if (ui.slide === id) ui.slide = 'cover'
          id = ui.deck[Math.min(i, ui.deck.length - 1)].id
        } else {
          const j = i + (d.wbrUp ? -1 : 1)
          ui.deck.splice(j, 0, ui.deck.splice(i, 1)[0])
        }
      }
      redraw(`[data-wbr-page="${id}"] > .an-split [data-wbr-show]`)
    }

    container.addEventListener('click', event => {
      const button = event.target.closest('button')
      if (!button || button.disabled) return
      const d = button.dataset
      if (d.anTrace || d.anStage || d.anAccount) return openTrace(container, weeks, d)
      if (modal.open) {
        if (modal.close) modal.close()
        else modal.open = false
      }
      if (d.anCrm) cc.go('crm', d.anCrm)
      else if (d.anOps) cc.go('operations', d.name || cc.selected, d.anOps)
      else if (d.anTab) {
        ui.tab = d.anTab
        redraw(`[data-an-tab="${ui.tab}"]`)
      } else if (d.anSection) {
        ui.section = d.anSection
        if (ui.section !== 'acquisition') ui.channel = 'All'
        redraw(`[data-an-section="${ui.section}"]`)
      } else if ('wbrEdit' in d) {
        ui.tab = 'builder'
        cc.go('analytics')
      } else if ('wbrPrint' in d) window.print()
      else if ('wbrOpen' in d) goToSlide('cover')
      else if (d.wbrShow) goToSlide(d.wbrShow)
      else if ('wbrNext' in d || 'wbrPrev' in d) step('wbrNext' in d ? 1 : -1)
      else if (Object.keys(d).some(k => k.startsWith('wbr'))) edit(d)
    })
    container.addEventListener('change', event => {
      const { value, dataset } = event.target
      if ('anChannel' in dataset) {
        ui.channel = value
        ui.section = 'acquisition'
        redraw('[data-an-channel]')
      } else if ('anGrain' in dataset) {
        ui.grain = value
        redraw('[data-an-grain]')
      } else if ('wbrJump' in dataset) goToSlide(value)
    })
    if (wbr) container.addEventListener('keydown', event => {
      if (modal.open || event.target.tagName === 'SELECT' || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        step(event.key === 'ArrowRight' ? 1 : -1)
      }
    })
  }

  cc.views.analytics = root => mount(root, false)
  cc.views.wbr = root => mount(root, true)
  cc.traceAccount = name => {
    cc.go('analytics', name)
    document.querySelector('.cc-analytics [data-an-account]')?.click()
  }
})()
