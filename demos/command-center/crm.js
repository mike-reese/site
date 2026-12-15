(() => {
  'use strict'

  const cc = window.cc
  const { stages, esc, date } = cc
  const order = Object.keys(stages)
  const descriptions = {
    received: 'They wrote first and are waiting for my answer.',
    engaged: 'I answered their request. Their next reply starts a conversation.',
    identified: 'I found a possible fit and haven’t reached out yet.',
    contacted: 'I reached out and haven’t confirmed a reply yet.',
    conversation: 'We’ve had a two-way exchange.',
    discovery_booked: 'A discovery call is scheduled. Qualification follows the conversation.',
    qualified: 'We agreed on a workload. An offer of credits leaves the account here.',
    trial: 'The team received trial credits. I still need to check whether they used them.',
    pricing: 'The team has booked a pricing call after the trial.',
    negotiating: 'The buyer confirmed a budget.',
    customer: 'I count a customer once the first invoice is paid.'
  }
  const colors = {
    channel: { Email: 'orange', LinkedIn: 'teal', 'No channel': 'gray' },
    track: { Outbound: 'ink', Inbound: 'green' },
    movement: { 'Changed stage': 'teal', 'Same stage': 'ink', 'New account': 'peach' }
  }
  const count = n => n + (n === 1 ? ' account' : ' accounts')
  const pieces = parts => parts.filter(Boolean).map(esc).join(' · ')
  const moved = event => event.before && event.stage !== event.before
  const transition = event => moved(event)
    ? stages[event.before] + ' → ' + stages[event.stage]
    : (event.before ? 'Still ' : 'Started at ') + stages[event.stage]
  const fresh = () => ({
    end: cc.end, name: cc.selected, day: cc.end, query: '', scope: '', stage: '',
    track: '', color: 'channel', sort: 'queue'
  })
  let saved
  cc.resetCrm = () => { saved = undefined }

  function atDay(accounts, day) {
    const records = []
    for (const account of accounts) {
      const history = account.history.filter(event => event.day <= day)
      const last = history.at(-1)
      if (!last) continue
      const contact = [...new Set([account.contact, ...history.map(e => e.person)])].filter(Boolean).join(', ')
      const since = history.findLast(moved)?.day ?? history[0].day
      const change = history.findLast(e => e.day > cc.end - 7 && moved(e))
      const movement = change ? 'Changed stage' : history[0].day > cc.end - 7 ? 'New account' : 'Same stage'
      records.push({
        name: account.name, contact, history, last, since, stage: last.stage, change, movement,
        track: account.inbound ? 'Inbound' : 'Outbound', review: last.kind === 'review',
        channel: history.findLast(event => event.channel)?.channel || 'No channel'
      })
    }
    return records
  }

  function filter(records, state) {
    const words = state.query.toLowerCase().trim().split(/\s+/)
    const match = record => {
      if (state.track && state.track !== record.track) return false
      if (state.scope && !record[state.scope]) return false
      const text = (record.name + ' ' + record.contact).toLowerCase()
      return words.every(word => text.includes(word))
    }
    const activity = state.scope === 'change' ? 'change' : 'last'
    const recent = (a, b) => b[activity].day - a[activity].day
    const sorts = {
      queue: (a, b) => Number(b.review) - Number(a.review) || recent(a, b),
      recent, oldest: (a, b) => -recent(a, b),
      stage: (a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || a.since - b.since,
      name: (a, b) => a.name.localeCompare(b.name, 'en')
    }
    const dots = records.filter(match)
    const rows = dots.filter(record => !state.stage || state.stage === record.stage)
    rows.sort((a, b) => sorts[state.sort](a, b) || sorts.name(a, b))
    return { dots, rows }
  }

  function dot(color, record) {
    const selected = record?.name === cc.selected
    const info = record
      ? ` data-crm-dot="${esc(record.name)}" title="${pieces([record.name, record.contact, stages[record.stage]])}"`
      : ''
    return `<i aria-hidden="true" class="cc-crm-point ${color}${selected ? ' picked' : ''}"${info}></i>`
  }

  function funnel(records, state) {
    const palette = colors[state.color]
    const columns = order.map(key => {
      const group = records.filter(r => r.stage === key)
      const points = group.map(r => dot(palette[r[state.color]], r)).join('')
      const lane = ['received', 'engaged'].includes(key) ? 'Inbound'
        : ['identified', 'contacted'].includes(key) ? 'Outbound' : ''
      return `<button type="button" data-crm-stage="${key}" aria-pressed="${key === state.stage}"
          aria-label="${esc(stages[key])}, ${count(group.length)}" aria-controls="crm-list">
        <span class="cc-crm-bay">${points}</span>
        <span class="cc-crm-caption">${lane==='Inbound' ? `<small>Inbound</small>` : ''}${esc(stages[key].replace('Inbound ',''))}</span>
        <b>${group.length}</b>
      </button>`
    }).join('')
    const key = Object.entries(palette).map(([name, color]) =>
      `<span>${dot(color)}${esc(name)}</span>`).join('')
    const picked = records.some(r => r.name === cc.selected)
      ? '<span><i class="cc-crm-point picked" aria-hidden="true"></i>Selected</span>' : ''
    return `<div class="cc-crm-stages">${columns}</div>
      <div class="cc-crm-key">${key}${picked}</div>`
  }

  function select(label, field, values, value) {
    const options = Object.entries(values).map(([key, text]) =>
      `<option value="${esc(key)}"${key === value ? ' selected' : ''}>${esc(text)}</option>`).join('')
    return `<label><span class="cc-label">${label}</span><select data-crm-${field}>${options}</select></label>`
  }

  function nextStep(record, day) {
    if (day < cc.end) {
      return `<p>Viewing ${date(day)} in the replay.</p>
        <button type="button" data-crm-end>Return to ${date(cc.end)} →</button>`
    }
    if (cc.end < cc.latest) {
      return `<p>This week is closed.</p>
        <button type="button" data-crm-latest>Open ${cc.week(cc.latest)} →</button>`
    }
    const action = cc.action(record.name)
    if (!action) {
      const payment = record.history.find(event => event.kind === 'paid')
      if (!payment) return '<p>No follow-up due. I’d wait for a reply.</p>'
      return `<p>First payment on ${date(payment.day)} · $${payment.amount.toLocaleString('en-US')}</p>`
    }
    const recipients = action.choices || []
    const outreach = action.view === 'crm' && action.channel
    const choose = outreach ? `<div class="cc-crm-send">
      ${recipients.length > 1 ? select('To', 'person', Object.fromEntries(recipients.map(r => [r, r])), recipients[0])
        : `<div class="cc-crm-to"><span class="cc-label">To</span><strong>${esc(recipients[0] || record.contact)}</strong></div>`}
      ${select('Channel', 'channel', { Email: 'Email', LinkedIn: 'LinkedIn' }, action.channel)}
    </div>` : ''
    return `<p>${esc(action.detail)}</p>${choose}
      <div class="cc-row cc-crm-actions">
        <button type="button" class="accent" data-crm-act>${esc(action.label)}</button>
        ${action.canIgnore ? '<button type="button" data-crm-ignore>Mark automatic</button>' : ''}
        ${outreach ? '<button type="button" data-crm-task>Open draft task →</button>' : ''}
      </div>`
  }

  function attribution(event) {
    const attempt = event.credit
    if (!attempt) return ''
    const channel = attempt.channel === 'Email' ? 'email' : esc(attempt.channel) + ' message'
    return `<p class="cc-crm-credit">I credit the ${date(attempt.day)} ${channel}, my last outreach before this reply.</p>`
  }

  function inspector(record, day, open) {
    if (!record) {
      return `<section class="cc-panel"><h3 id="crm-name" tabindex="-1">${esc(cc.selected)}</h3>
        <p>No activity by ${date(day)}. Pick another account in the funnel.</p>
        ${day < cc.end ? '<button type="button" data-crm-end>Return to week end</button>' : ''}
        ${cc.end < cc.latest ? '<button type="button" data-crm-latest>Open latest week</button>' : ''}</section>`
    }
    const { name, contact, track, stage, since, last, history } = record
    const message = ['review', 'received'].includes(last.kind) ? `“${esc(last.text)}”` : esc(last.text)
    const timeline = history.map(event =>
      `<li data-crm-event="${esc(event.kind)}">
        <div>${pieces([date(event.day), event.channel, event.person])}</div>
        <strong>${esc(event.label)}</strong>
        <p>${esc(event.text)}</p>
        <div class="cc-crm-transition">${esc(transition(event))}</div>
        ${attribution(event)}
      </li>`).join('')
    return `<section class="cc-panel cc-crm-decision" aria-labelledby="crm-name">
      <div class="cc-crm-identity">
        <h3 id="crm-name" tabindex="-1">${esc(name)}</h3>
        <span>${pieces([contact, track])}</span>
      </div>
      <p class="cc-crm-since"><b>${esc(stages[stage])}</b> since ${date(since)}</p>
      <div class="cc-crm-latest" data-crm-kind="${esc(last.kind)}">
        <div class="cc-label">${pieces([record.review ? 'To review' : last.label, last.channel, date(last.day)])}</div>
        <p>${message}</p>
        ${attribution(last)}
      </div>
      <div class="cc-crm-next">${nextStep(record, day)}</div>
      ${day === cc.end ? '<button type="button" data-crm-analytics>See weekly activity →</button>' : ''}
    </section>
    <details class="cc-panel cc-crm-timeline"${open ? ' open' : ''}>
      <summary>Account history (${history.length})</summary>
      <ol id="crm-history">${timeline}</ol>
    </details>`
  }

  function accountList(rows, state) {
    if (!rows.length) return '<p class="cc-crm-none">No accounts match this view.</p>'
    const movedOnly = state.scope === 'change'
    const body = rows.map(row => {
      const event = movedOnly ? row.change : row.last
      const change = movedOnly ? transition(event) : row.review ? 'To review' : event.label
      return `<li><button type="button" data-crm-account="${esc(row.name)}"
          aria-current="${row.name === cc.selected}" aria-controls="crm-record">
        <span><strong>${esc(row.name)}</strong><small>${esc(row.contact)}</small></span>
        <span class="cc-crm-route">${esc(row.track)}</span>
        <span>${esc(stages[row.stage])}<small>Since ${date(row.since)}</small></span>
        <span>${esc(change)}<small>${pieces([date(event.day), event.channel])}</small></span>
      </button></li>`
    }).join('')
    return `<div class="cc-crm-headings cc-label" aria-hidden="true">
      <span>Account · contact</span><span class="cc-crm-route">Track</span><span>Stage</span>
      <span>${movedOnly ? 'Last move' : 'Last activity'}</span>
    </div><ul>${body}</ul>`
  }

  function workspace(state) {
    return `<div class="cc-crm">
      <header class="cc-crm-top">
        <h2><img src="${esc(cc.logo)}" alt="Subconscious"><span>GTM</span><span class="cc-crm-sr">CRM</span></h2>
        <div class="cc-crm-find">
          <input type="search" id="crm-search" aria-label="Search accounts and contacts" autocomplete="off" maxlength="64"
            aria-controls="crm-matches crm-list" placeholder="Search accounts and contacts" value="${esc(state.query)}">
          <div id="crm-matches" hidden></div>
        </div>
        <div class="cc-crm-modes">
          <button type="button" data-crm-scope="review" aria-controls="crm-list">To review <b></b></button>
          <button type="button" data-crm-scope="change" aria-controls="crm-list">What moved <b></b></button>
        </div>
      </header>
      <div class="cc-crm-grid">
        <div id="crm-record"></div>
        <div class="cc-crm-main">
          <section class="cc-crm-chart" aria-labelledby="crm-chart-title">
            <div class="cc-crm-chart-header">
              <h3 id="crm-chart-title">Account funnel <span></span></h3>
              <div class="cc-crm-replay">
                <label for="crm-day">Replay <output for="crm-day"></output></label>
                <input type="range" id="crm-day" min="${cc.end - 6}" max="${cc.end}" step="1" value="${state.day}">
                <button type="button" data-crm-end>Week end</button>
              </div>
            </div>
            <div id="crm-funnel"></div>
            <p>Pick a dot to open an account or a stage to see its list.</p>
          </section>
          <section class="cc-panel cc-crm-directory" aria-labelledby="crm-results">
            <div class="cc-crm-filters">
              ${select('Color by', 'color', { channel: 'Last channel', track: 'Track', movement: 'Progress' }, state.color)}
              ${select('Track', 'track', { '': 'All tracks', Inbound: 'Inbound', Outbound: 'Outbound' }, state.track)}
              ${select('Sort by', 'sort', {
                queue: 'Review first', recent: 'Newest first', oldest: 'Oldest first', stage: 'Stage', name: 'Account A–Z'
              }, state.sort)}
              <button type="button" data-crm-clear>Clear filters</button>
            </div>
            <h3 id="crm-results" tabindex="-1" aria-live="polite" aria-atomic="true"></h3>
            <p id="crm-explain"></p>
            <div id="crm-list"></div>
          </section>
        </div>
      </div>
    </div>`
  }

  cc.views.crm = root => {
    const state = saved?.end === cc.end && saved.name === cc.selected ? { ...saved } : fresh()
    const { accounts } = cc.snapshot()
    root.innerHTML = workspace(state)
    const view = root.querySelector('.cc-crm')
    const get = selector => view.querySelector(selector)
    const input = get('#crm-search')
    const matches = get('#crm-matches')
    const day = get('#crm-day')
    const track = get('[data-crm-track]')
    let records
    let visible

    function focus(selector) {
      const target = root.querySelector(selector)
      if (!target) return
      target.focus({ preventScroll: true })
      const top = target.getBoundingClientRect().top
      if (top < 0 || top > window.innerHeight * 0.58) target.scrollIntoView?.({ block: 'start' })
    }

    function refreshTimeline() {
      const open = get('.cc-crm-timeline')?.open ?? window.matchMedia?.('(min-width: 990px)').matches
      records = atDay(accounts, state.day)
      get('#crm-record').innerHTML = inspector(records.find(r => r.name === state.name), state.day, open)
      day.value = state.day
      day.setAttribute('aria-valuetext', date(state.day))
      get('.cc-crm-replay output').textContent = date(state.day)
      get('.cc-crm-replay button').disabled = state.day === cc.end
      refreshList()
    }

    function refreshList() {
      visible = filter(records, state)
      const { dots, rows } = visible
      for (const button of view.querySelectorAll('[data-crm-scope]')) {
        const key = button.dataset.crmScope
        button.querySelector('b').textContent = records.filter(r => r[key]).length
        button.setAttribute('aria-pressed', String(key === state.scope))
      }
      get('#crm-chart-title span').textContent = '· ' + count(dots.length)
      get('#crm-funnel').innerHTML = funnel(dots, state)
      get('.cc-crm-filters [data-crm-clear]').disabled = !(state.track || state.scope || state.query || state.stage)
      const scope = { review: 'To review', change: 'What moved' }[state.scope]
      const query = state.query.trim() && '“' + state.query.trim() + '”'
      get('#crm-results').textContent = [scope, state.track, stages[state.stage], query, count(rows.length), date(state.day)].filter(Boolean).join(' · ')
      const notes = []
      if (state.stage) notes.push(descriptions[state.stage])
      if (state.scope === 'change') notes.push('Accounts that changed stage since ' + date(cc.end - 6) + '.')
      get('#crm-explain').textContent = notes.join(' ')
      get('#crm-list').innerHTML = accountList(rows, state)
    }

    function updateSearch() {
      const { rows } = visible
      matches.hidden = !state.query.trim()
      if (matches.hidden) return matches.replaceChildren()
      matches.innerHTML = rows.slice(0, 4).map(r =>
        `<button type="button" data-crm-account="${esc(r.name)}"><strong>${esc(r.name)}</strong> · ${esc(r.contact)}</button>`
      ).join('') + (rows.length > 4 ? `<button type="button" data-crm-show>See ${count(rows.length)} ↓</button>` : '')
        + (!rows.length ? '<p>No matches in this view.</p><button type="button" data-crm-clear>Clear filters</button>' : '')
    }

    function clear() {
      state.query = input.value = ''
      state.track = track.value = ''
      state.scope = state.stage = ''
      matches.hidden = true
      matches.replaceChildren()
    }

    function update(redraw = refreshList) {
      saved = { ...state }
      redraw()
    }

    function pick(name) {
      saved = { ...state, name }
      cc.select(name)
      focus('#crm-name')
    }

    refreshTimeline()
    day.addEventListener('input', () => {
      state.day = Number(day.value)
      update(refreshTimeline)
    })
    for (const key of ['track', 'color', 'sort']) {
      get('[data-crm-' + key + ']').addEventListener('change', event => {
        state[key] = event.target.value
        update()
      })
    }
    input.addEventListener('input', () => {
      state.query = input.value
      update()
      updateSearch()
    })
    input.addEventListener('focus', updateSearch)
    matches.addEventListener('pointerdown', event => {
      if (event.target.closest('button')) event.preventDefault()
    })
    get('.cc-crm-find').addEventListener('focusout', event => {
      if (!event.currentTarget.contains(event.relatedTarget)) matches.hidden = true
    })
    view.addEventListener('keydown', event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const target = event.target
      if (event.key === '/' && !target.matches('input, select')) {
        event.preventDefault()
        input.focus()
        input.select()
        return
      }
      const searching = target.closest('.cc-crm-find')
      if (searching && event.key === 'Escape') {
        event.preventDefault()
        state.query = input.value = ''
        update()
        input.focus()
        matches.hidden = true
      }
      if (target === input && event.key === 'Enter' && visible.rows.length) {
        event.preventDefault()
        pick(visible.rows[0].name)
      }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
      if (!searching && !target.closest('#crm-list, #crm-results')) return
      const buttons = [...view.querySelectorAll(searching ? '#crm-matches button' : '#crm-list button')]
      if (searching && matches.hidden) return
      const next = buttons.indexOf(target) + (event.key === 'ArrowDown' ? 1 : -1)
      event.preventDefault()
      if (searching && next < 0) input.focus()
      else buttons[next]?.focus()
    })
    view.addEventListener('click', event => {
      const target = event.target.closest('[data-crm-dot], button')
      if (!target || target.disabled) return
      const data = target.dataset
      if (data.crmAccount || data.crmDot) {
        if (data.crmDot) state.stage = ''
        pick(data.crmAccount || data.crmDot)
      } else if (data.crmStage || data.crmScope || 'crmClear' in data || 'crmShow' in data) {
        if (data.crmStage) state.stage = state.stage === data.crmStage ? '' : data.crmStage
        if (data.crmScope) {
          const toggle = state.scope !== data.crmScope
          clear()
          if (toggle) state.scope = data.crmScope
        }
        if ('crmClear' in data) clear()
        matches.hidden = true
        update()
        focus('#crm-results')
      } else if ('crmEnd' in data) {
        state.day = cc.end
        update(refreshTimeline)
        focus('#crm-name')
      } else if ('crmLatest' in data) {
        cc.setWeek(cc.latest)
        focus('#crm-name')
      } else if ('crmAnalytics' in data) {
        cc.traceAccount(state.name)
      } else if ('crmTask' in data) {
        cc.go('operations', state.name, 'tasks')
      } else if ('crmAct' in data || 'crmIgnore' in data) {
        saved = { ...state, scope: '', stage: '' }
        if ('crmIgnore' in data) cc.ignore(state.name)
        else cc.act(state.name, {
          person: get('[data-crm-person]')?.value,
          channel: get('[data-crm-channel]')?.value
        })
        if (cc.view === 'crm') focus('#crm-name')
      }
    })
  }
})()
