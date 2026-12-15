(() => {
  'use strict'
  const cc=window.cc
  const e=cc.esc
  const n=v=>Number(v).toLocaleString('en-US')
  const duration=m=>m<60 ? m+'m' : Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'')
  const inWeek=d=>d>cc.end-7&&d<=cc.end
  const order=(a,b)=>a.priority-b.priority || a.due-b.due || a.day-b.day || a.name.localeCompare(b.name)
  const held=t=>t.status!=='Done'
  const labels={map:'Operating Map',factory:'Factory',decide:'Needs Decision',morning:'Morning Updates',experiments:'Experiments',projects:'Projects',tasks:'Daily Tasks',workload:'Weekly Workload',strategy:'Strategy',jobs:'Agent Jobs'}
  const count=(rows,status)=>rows.filter(x=>x.status===status).length
  const choice=(values,active,format=x=>x)=>values.map(k=>`<option value="${k}" ${k===active?'selected':''}>${e(format(k))}</option>`).join('')
  const link=(name,title)=>`<button data-ops-record="${e(name)}" class="op-link">${e(title || name)} →</button>`
  const pill=status=>`<span class="op-status op-${status.toLowerCase()}">${status}</span>`
  const compact=(desc,value)=>`<div><div class="cc-label">${desc}</div><strong>${value}</strong></div>`
  let picked='',lastState='',filter='Open',role='All'
  cc.resetOps=()=>{picked='';lastState='';filter='Open';role='All'}
  function head(model) {
    const open=model.tasks.filter(held), jobs=model.jobs.filter(j=>inWeek(j.finished)||!j.finished)
    const tabs=Object.entries(labels).map(([tab,label])=>`<button type="button" data-ops-tab="${tab}" aria-pressed="${cc.tab===tab}">${label}${tab==='jobs' && jobs.some(j=>j.status==='Review')?' · '+count(jobs,'Review')+' for review':''}</button>`).join('')
    return `<header class="op-top"><div><div class="cc-label">Command Center · Primary Operating Surface</div><h2>Operations</h2></div>
     <nav class="cc-row" aria-label="Operations">${tabs}</nav></header>
     <section ${cc.tab==='map'||cc.tab==='workload'?'hidden':''} class="op-numbers" aria-label="Week at a glance">
     ${compact('Open tasks',open.length)}
     ${compact('Completed',model.work.completed)}
     ${compact('My time',duration(model.work.minutes))}
     ${compact('Agent runs',model.work.runs)}
     ${compact('For review',count(model.jobs,'Review'))}
     ${compact('Customers',model.accounts.filter(a=>a.stage==='customer').length)}
     </section>`
  }
  function assignment(t) {
    const budgets=cc.capacity()
    return `<div class="op-assignment">
      <h4>Assign the prep to an agent</h4>
      <blockquote>${e(t.prompt)}</blockquote>
      <p class="op-meta">Estimate · ${n(t.expected)} tokens. The job has to fit both time windows.</p>
      ${budgets.map(b=>`<div class="op-pool">
      <div><strong>${b.provider}</strong> <span class="op-meta">${n(b.session)} left in 5h · ${n(b.weekly)} this week</span></div>
      <button class="primary" data-assign="${b.provider}" ${t.expected>b.left?'disabled':''}>${t.expected>b.left?'Over budget':'Assign to '+b.provider}</button></div>`).join('')}
      <p class="op-meta">The sample uses token budgets to illustrate account limits. You can always do the work yourself.</p>
    </div>`
  }
  function estimates(t) {
    return `<details class="op-edit"><summary>Change priority or time estimate</summary>
    <div class="cc-row">
      <label>Priority<select id="op-priority">${choice([1,2,3],t.priority,i=>'P'+i)}</select></label>
      <label>My time<select id="op-estimate">${choice([5,10,15,30,45,60],t.estimate,m=>m+' min')}</select></label>
      <button data-ops-save class="primary">Update plan</button>
    </div></details>`
  }
  function focused(t) {
    const job=cc.job(t)
    const can=cc.end===cc.latest && t && held(t)
    const a=cc.account()
    if (!t) return `<section class="cc-panel op-detail">
      <p class="cc-label">${e(a.name)} · ${cc.stages[a.stage]}</p>
      <h3 data-ops-focus tabindex="-1">${a.stage==='customer'?'Paid · $240':'No open task'}</h3>
      <p>${e(a.history.at(-1).text)}</p>
      <div class="cc-row"><button data-ops-trace class="primary">Trace in Analytics</button>
      <button data-ops-report>Open weekly review</button>${link(a.name,'Account history')}</div></section>`
    const done=!held(t)
    const who=cc.action(t.name)
    const explanation=done ? t.reason || t.result || t.origin : who?.detail || t.origin
    const action=can? (job
      ? `<button class="primary" data-open-job="${job.id}">${job.provider} · ${job.status} · Open ${job.id} →</button>`
      : `<div class="cc-row op-next">
        <button class="${t.agent?'':'primary'}" data-ops-finish>${t.agent?'Do it myself · ':''}${e(t.label)}</button>
        ${t.type==='review'?'<button data-ops-ignore>Mark as automatic</button>':''}
        </div>`) : ''
    return `<section class="cc-panel op-detail" aria-labelledby="op-action-title">
      <div class="op-over"><span class="cc-label">${t.id} · ${e(t.name)} · ${cc.stages[a.stage]}</span>${pill(t.status)}</div>
      <h3 id="op-action-title" data-ops-focus tabindex="-1">${e(t.title)}</h3>
      <p>${e(explanation)}</p>
      <div class="op-timing"><span>${done?'Closed '+cc.date(t.closed):'P'+t.priority+' · Due '+cc.date(t.due)}</span><span>Estimate ${duration(t.estimate)}${done?' · Logged '+duration(t.minutes):''}</span></div>
      ${can&&t.agent&&!job?assignment(t):''}
      ${action}
      ${can?estimates(t):''}
      <div class="cc-row">${link(t.name,'Account history')}${job&&done?`<button class="op-link" data-open-job="${job.id}">Agent record →</button>`:''}</div>
    </section>`
  }
  function tasks(model) {
    const inScope=model.tasks.filter(t=>held(t)||inWeek(t.closed))
    const open=inScope.filter(held).sort(order)
    const done=inScope.filter(t=>!held(t)).reverse()
    let rows=filter==='Done'?done:filter==='Review'?open.filter(t=>t.status==='Review'):open
    if(role==='Agent') rows=rows.filter(t=>t.job)
    if(role==='Mine') rows=rows.filter(t=>!t.job)
    const marketing=(cc.marketingTasks?.()||[]).filter(x=>x.status===filter&&role!=='Agent'&&cc.end===cc.latest)
    const selected=picked && inScope.find(t=>t.id===picked) || cc.planTask()
    return `<div class="op-split">
      <section class="cc-panel op-queue">
        <header><h3>Daily Tasks</h3><div class="cc-row"><label class="op-label">Owner <select id="op-owner">${choice(['All','Mine','Agent'],role,k=>k==='All'?'All owners':k)}</select></label></div></header>
        <div class="cc-row op-filters">${[['Open',open.length],['Review',count(open,'Review')],['Done',done.length]].map(([f,num])=>`<button data-ops-filter="${f}" aria-pressed="${filter===f}">${f} · ${num}</button>`).join('')}</div>
        <div class="op-grid op-titles cc-label"><span>Status</span><span>Task and account</span><span>Owner</span><span>${filter==='Done'?'Logged':'LOE'}</span></div>
        ${rows.map(t=>`<button data-task="${t.id}" data-account="${e(t.name)}" class="op-grid op-item" data-unit="Time" aria-current="${t.id===selected?.id}">
          <span>${pill(t.status)}<small>${held(t)?'P'+t.priority+' · '+cc.date(t.due):cc.date(t.closed)}</small></span>
          <span>${e(t.title)}<small>${e(t.name)} · ${t.id}</small></span>
          <span>${cc.job(t)?.provider||'Me'}<small>${t.job||'Personal'}</small></span>
          <span data-unit="Time">${duration(held(t)?t.estimate:t.minutes)}</span>
        </button>`).join('')||'<p class="op-empty">No tasks in this view. Choose a different owner or status.</p>'}
        ${marketing.length?`<h3>Marketing</h3>${marketing.map(x=>`<button class="op-grid op-item" data-mkt-step="${x.step}" data-mkt-asset="${x.assetId}"><span>${pill(x.status)}</span><span>${e(x.title)}<small>${e(x.id)}</small></span><span>Me</span><span>Open →</span></button>`).join('')}`:''}
        <p class="op-meta">Open work is ordered by priority, then due date. LOE is my estimated level of effort. Completed work shows the time I logged.</p>
      </section>
      ${focused(selected)}
    </div>`
  }
  function jobRecord(j) {
    if (!j) return '<div class="cc-panel op-detail"><h3>No jobs yet</h3><p>Open Daily Tasks and choose work to delegate.</p><button data-ops-tab="tasks">Daily Tasks →</button></div>'
    const can=cc.end===cc.latest
    const t=cc.snapshot().tasks.find(t=>t.id===j.taskId)
    const states=['Queued','Running','Review',j.status==='Returned'?'Returned':'Approved']
    const action={
      Queued:'<button data-job-run class="primary">Start agent run</button>',
      Running:'<button data-job-run class="primary">See agent output</button>',
      Review:`<button data-ops-finish class="primary">Use work · ${e(t.label)}</button><button data-job-return>Return for rework</button>`,
      Returned:'<button data-ops-tab="tasks">See task →</button>',
      Approved:'<button data-ops-trace>See activity in Analytics →</button>'
    }
    return `<section class="cc-panel op-detail">
      <div class="op-over"><span class="cc-label">${j.id} · ${j.provider} · ${e(j.name)}</span>${pill(j.status)}</div>
      <h3 data-ops-focus tabindex="-1">${e(j.title)}</h3>
      <ol class="op-track">${states.map((k,i)=>`<li class="${i<=states.indexOf(j.status)?'op-past':''}" ${j.status===k?'aria-current="step"':''}>${k}</li>`).join('')}</ol>
      <h4>Work order · ${t.id}</h4><p>${e(j.prompt)}</p>
      ${j.result?`<h4>Agent output</h4><blockquote id="op-output">${e(j.result)}</blockquote>`:'<p class="op-meta">Step through this simulated run. The account won’t advance until you review the result.</p>'}
      <div class="op-timing"><span>${j.result?'Used '+n(j.tokens):'Reserved '+n(j.expected)} tokens</span><span>${j.result?duration(j.minutes)+' of agent time':'Started '+cc.date(j.day)}</span></div>
      ${can?`<div class="cc-row">${action[j.status]}</div>`:''}
      ${link(j.name,'Account history')}
    </section>`
  }
  function jobs(model) {
    const list=model.jobs.filter(j=>!j.finished||inWeek(j.finished)||j.status==='Review'||j.id===picked)
    const sorted=list.slice().reverse().sort((a,b)=>Number(['Approved','Returned'].includes(a.status))-Number(['Approved','Returned'].includes(b.status)))
    const active=sorted.find(j=>j.id===picked) || sorted.find(j=>j.name===cc.selected) || sorted[0]
    return `<div class="op-split"><section class="cc-panel op-queue">
      <p class="cc-label">Run ledger · ${cc.week(cc.end)}</p>
      <h3>Automated Agent Jobs</h3>
      <div class="op-grid op-titles cc-label"><span>Last run</span><span>Job and account</span><span>Agent</span><span>Tokens</span></div>
      ${sorted.map(j=>`<button data-job="${j.id}" class="op-grid op-item" data-unit="Tokens" aria-current="${j.id===active?.id}">
      <span>${pill(j.status)}<small>${cc.date(j.finished??j.day)}</small></span>
      <span>${e(j.title)}<small>${e(j.name)} · ${j.id}</small></span>
      <span>${j.provider}<small>${j.taskId}</small></span><span data-unit="Tokens">${j.result?n(j.tokens):'—'}</span></button>`).join('') || '<p class="op-empty">No runs this week.</p>'}
      <p class="op-meta">Each run has its own record, even if you send the result back. Reviews carry over until you close them.</p>
    </section>${jobRecord(active)}</div>`
  }
  function workload(model) {
    const w=model.work
    const all=cc.capacity()
    const blocks = model.tasks.filter(held).sort(order)
    let left=w.available-w.minutes
    const percent=m=>Math.max(0,Math.min(100,100*m/w.available))+'%'
    const timeline=blocks.map(t=>{
      const available=left>=t.estimate
      if(available) left-=t.estimate
      return `<button data-open-task="${t.id}" class="op-timeline">
        <strong>P${t.priority} · ${duration(t.estimate)}</strong><span>${e(t.title)}<small>${e(t.name)}</small></span>
        <span>${available?duration(left)+' left':'Move to next week'}</span></button>`
    }).join('')
    const gap=w.available-w.minutes-w.planned
    return `<div class="op-capacity">
      <section class="cc-panel"><p class="cc-label">My time · ${cc.week(cc.end)}</p>
      <h3>${gap<0?duration(-gap)+' over plan':duration(gap)+' unallocated'}</h3>
      <div class="op-meter"><span style="width:${percent(w.minutes)}"></span><i style="width:${percent(w.planned)}"></i></div>
      <div class="op-splitline"><span>${duration(w.minutes)} logged</span><span>${duration(w.planned)} to do</span><span>${duration(w.available)} budget</span></div>
      <p>Schedule the work with the highest priority first. Change a task’s estimate to see what still fits. A blocked task leaves room for a shorter one.</p></section>
      <section class="cc-panel"><p class="cc-label">Agent capacity · token budgets</p><h3>${n(w.tokens)} used of ${n(w.quota)}</h3>
      ${all.map(b=>`<div class="op-limit"><strong>${b.provider}</strong><span>${n(b.session)} left in 5h</span><span>${n(b.weekly)} this week</span></div>`).join('')}
      <p>Queueing reserves the estimate. Finishing replaces it with measured use. The smaller balance limits the next assignment. These budgets are examples.</p></section>
      <section class="cc-panel"><p class="cc-label">Remaining tasks by priority</p><h3>What fits in my week?</h3>${timeline||'<p>No remaining tasks.</p>'}</section>
      <section class="cc-panel"><p class="cc-label">Closed work</p><h3>Where did my time go?</h3>
      ${cc.weeks.filter(d=>d<=cc.end).map(d=>{const r=cc.snapshot(d);const done=r.tasks.filter(t=>inWeekFor(t.closed,d))
      return `<button class="op-timeline" data-ops-period="${d}"><strong>${cc.week(d)}</strong><span>${done.length} tasks · ${duration(r.work.minutes)}<small>${done.filter(t=>t.job).length} with agent work</small></span><span>${r.work.runs} agent runs</span></button>`}).join('')}
      <p>My clock counts minutes on completed tasks. I can have two agents working at once. Their run time stays on their own records.</p>
      <div class="cc-row"><button data-ops-analytics>Open Analytics</button><button data-ops-report>Weekly review</button></div></section>
    </div>`
  }
  const inWeekFor=(day,d)=>day>d-7&&day<=d
  cc.views.operations = root => {
    const model=cc.snapshot()
    if(!labels[cc.tab]) cc.tab='tasks'
    const signature=[cc.end,cc.selected,cc.tab,model.work.completed,model.jobs.length].join('-')
    if(lastState!==signature){picked='';role='All';filter='Open';lastState=signature}
    function render(){
      const own=cc.views[cc.tab]
      root.innerHTML=`<div class="cc-ops">${head(model)}<div id="ops-content">${own?'':({tasks,jobs,workload})[cc.tab]?.(model)||''}</div></div>`
      if(own)own(root.querySelector('#ops-content'))
      const app=root.querySelector('.cc-ops')
      const owner=app.querySelector('#op-owner')
      if(owner)owner.onchange=()=>{role=owner.value;render();root.querySelector('#op-owner').focus()}
      app.onclick=(event)=>{
        const b=event.target.closest('button')
        if(!b||b.disabled)return
        const d=b.dataset
        if(d.opsTab){picked='';return cc.go('operations',cc.selected,d.opsTab)}
        if(own)return
        if(d.mktStep)return cc.openMarketing(d.mktStep==='gate1'?'review':'workshop',d.mktAsset)
        if(d.opsRecord)return cc.go('crm',d.opsRecord)
        if(d.opsFilter){filter=d.opsFilter;render();root.querySelector('[data-ops-filter="'+filter+'"]').focus();return}
        if(d.task||d.job||d.openTask||d.openJob){
          const id=d.task||d.job||d.openTask||d.openJob
          const chosen=[...model.jobs,...model.tasks].find(x=>x.id===id)
          cc.selected=chosen.name
          if(d.openTask||d.openJob){cc.tab=d.openJob?'jobs':'tasks';lastState=[cc.end,cc.selected,cc.tab,model.work.completed,model.jobs.length].join('-');role='All';filter=held(chosen)?'Open':'Done'}
          picked=id
          render()
          const target=root.querySelector('.op-detail')
          target.querySelector('h3').focus({preventScroll:true})
          if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().top>window.innerHeight-180)target.scrollIntoView({block:'start'})
          return
        }
        if(d.assign){picked='';return cc.assign(d.assign)}
        if(d.jobRun!=null)return cc.run()
        if(d.jobReturn!=null){picked='';return cc.run(cc.selected,'return')}
        if(d.opsFinish!=null){picked='';return cc.finish()}
        if(d.opsIgnore!=null){picked='';return cc.ignore()}
        if(d.opsPeriod!=null)return cc.setWeek(d.opsPeriod)
        if(d.opsReport!=null)return cc.go('wbr')
        if(d.opsTrace!=null)return cc.traceAccount(cc.selected)
        if(d.opsAnalytics!=null)return cc.go('analytics')
        if(d.opsSave!=null){picked='';return cc.prioritize(cc.selected,Number(app.querySelector('#op-priority').value),Number(app.querySelector('#op-estimate').value))}
      }
    }
    render()
  }
})()
