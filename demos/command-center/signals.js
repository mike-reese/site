(() => {
  'use strict'
  const cc=window.cc, esc=cc.esc
  const tabs={review:'Morning Review',sources:'Sources & Watchlist',performance:'Performance'}
  const scopes={due:'Due',later:'Later',dismiss:'Dismissed',routed:'Routed',outbound:'Outbound today',marketing:'Marketing today',all:'All'}
  const kinds=['GitHub','Company feed','Trend feed']
  const states=['Active','Archived','Paused','Failed','No successful check','Stale','Quiet','Healthy']
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
  const opts=(labels,current)=>labels.map((v,i)=>`<option value="${i}"${Number(current)===i?' selected':''}>${esc(v)}</option>`).join('')
  const stamp=ts=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(ts)
  const day=ms=>new Date(ms-28800000).toISOString().slice(0,10)
  const dt=d=>Date.UTC(2026,11,d,16)
  const receipt=(r,v)=>r.action===v||r.action==='both'
  const pending=r=>['due','later'].includes(r.action)
  const attention=s=>['Failed','Stale','No successful check'].includes(s.health)
  const active=s=>!['Paused','Archived'].includes(s.health)
  const blank=()=>({search:'',kind:0,health:0,review:false,selected:0})
  const allPerf=()=>({channel:0,source:0,campaign:0,from:'2026-12-01',to:'2026-12-13'})
  let src,rows,ui
  const init=cc.resetSignals=()=>{
    ui={tab:'review',scope:'due',now:dt(13),selected:[],filters:blank(),message:'',focus:0,group:0,perf:allPerf(),drill:null,undo:[],editing:null}
    src=[
      ['arXiv cs.AI Agent & Inference Preprints',2,'Healthy','arxiv.org · agent memory, long context, inference'],
      ['GitHub Releases: Anthropic Python SDK',2,'Stale','anthropic-sdk-python · release notes'],
      ['GitHub Releases: OpenAI Python SDK',2,'Quiet','openai-python · release notes'],
      ['GitHub Releases: SGLang',2,'Failed','sglang · inference engines'],
      ['GitHub Releases: vLLM',2,'Healthy','vllm · inference engines'],
      ['Hacker News: Context Engineering & Long-Running Agents',2,'No successful check','agent reliability · context engineering'],
      ['Hacker News: LLM Inference, vLLM, SGLang & Token Economics',2,'Quiet','serving cost · throughput'],
      ['Hugging Face Blog RSS',2,'Healthy','models · research'],
      ['Flint Harbor / report-checks',0,'Healthy','flint-harbor/report-checks · pull requests'],
      ['Paper Kite engineering',1,'Healthy','Paper Kite · engineering updates'],
      ['Lime Circuit / planner',0,'Healthy','lime-circuit/planner · issues'],
      ['Quartz Nest / coding assistant',0,'Healthy','quartz-nest/coding-assistant · pull requests']
    ].map(([name,k,health,endpoint],id)=>({id,name,kind:kinds[k],health,endpoint,revision:0,attempt:health==='No successful check'?null:dt(13)-60000*(10+id),success:health==='No successful check'?null:dt(['Stale','Failed'].includes(health)?11:13)-60000*(10+id),log:[]}))
    rows=[
      [8,'Flint Harbor','Data lead','Added a second pass to catch missing line items','We rerun an entire 300-page report to find two discrepancies. Can we check the tables that changed?',13,'due'],
      [9,'Paper Kite','Developer','What broke six hours into our overnight review','Our code reviewer loses the original task after it reads hundreds of files. We saved the failing run to try on a second model.',13,'due'],
      [0,'','','How long can an agent keep track of a plan?','A test changes one constraint halfway through a task. The authors count both missed updates and unnecessary changes.',13,'due'],
      [11,'Quartz Nest','Founder','Comparing two open models for code completion','Which one keeps the original test intact when it edits the implementation?',13,'due'],
      [4,'','','A queue for repeated prompts','The example separates time spent waiting for a worker from time spent processing the first request.',12,'later'],
      [10,'Lime Circuit','Founder','Can we restart just the step that failed?','The planner currently repeats every tool call after a failed step. The team is comparing the cost of each retry.',2,'outbound'],
      [7,'','','Measuring retries on a long task','A worked example reports cost per completed task across short and long prompts.',7,'marketing'],
      [0,'','','A survey of speech recognition datasets','The paper covers audio transcription. There is no agent workload to test here.',13,'dismiss'],
      [4,'','','Sharing a prefix across requests','A code assistant reuses its system prompt for every file it processes.',13,'marketing']
    ].map(([source,name,person,title,text,date,action],id)=>({id,source,name,person,title,text,time:dt(date)-(id+1)*180000,action,decision:action==='due'?0:dt(date),version:1,actor:false,delay:60,returnAt:dt(13)+3600000,used:date<10?[action]:[],previous:null}))
  }
  init()
  const matches=(r,key)=>key==='all'||(key==='routed'?['outbound','marketing','both'].includes(r.action):['outbound','marketing'].includes(key)?receipt(r,key)&&day(r.decision)===day(ui.now):r.action===key)
  const list=()=>rows.filter(r=>matches(r,ui.scope))
  const canSend=r=>!!r.name&&(src[r.source].kind==='GitHub'||r.actor)
  const selected=()=>ui.selected.map(i=>rows[i])
  const tabBar=(names,attr,activeKey)=>Object.entries(names).map(([id,name])=>`<button data-${attr}="${id}"${id===activeKey?' aria-current="page"':''}>${esc(name)}</button>`).join('')
  const notice=()=>ui.message?`<div class="sg-banner cc-row" role="status"><span>${esc(ui.message)}</span>${ui.undo.length?'<button data-route="undo" data-batch="undo">Undo</button>':''}</div>`:''
  const historyLink=r=>`<button class="sg-link" data-source="${r.source}">Source history</button>`
  function choices(batch){
    const disabled=batch.every(canSend)?'':' disabled'
    const attrs=`data-targets="${batch.map(r=>r.id).join(',')}"`
    const delay=batch[0].delay
    return `<div class="cc-row sg-actions">${['outbound','marketing','both','dismiss','later'].map(k=>`<button data-route="${k}" ${attrs}${k==='outbound'||k==='both'?disabled:''}>${cap(k)}</button>`).join('')}
      <select aria-label="Return after" data-delay="${batch[0].id}">${[[5,'5 minutes'],[60,'1 hour'],[1440,'24 hours'],[10080,'7 days']].map(([n,name])=>`<option value="${n}"${n===delay?' selected':''}>${name}</option>`).join('')}</select>
      <small>Returns ${stamp(ui.now+60000*delay)}</small>
      ${disabled?'<small>For Outbound or Both, select at least one verified person per feed item.</small>':''}</div>`
  }
  function item(r,index,group=1){
    const s=src[r.source],check=ui.selected.includes(r.id)
    const controls=pending(r)?choices([r]):`<div class="cc-row">${['outbound','marketing'].filter(v=>receipt(r,v)).map(v=>`<button data-consume="${v}" data-id="${r.id}">Open ${cap(v)} ${r.used.includes(v)?'workspace':'handoff'} →</button>`).join('')}${r.used.length?`<small>Used by ${r.used.map(cap).join(' and ')}</small>`:`<button data-route="undo" data-targets="${r.id}">Undo</button>`}</div>`
    return `<div class="sg-group">${group?`<h3>${esc(r.person||s.name)} <span>· ${group} on this page</span></h3>`:''}
      <article class="sg-item" data-observation="${r.id}" tabindex="${index===0?0:-1}">
        <div class="cc-row">${pending(r)?`<label class="sg-check"><input type="checkbox" data-check="${r.id}" aria-label="Select ${esc(r.title)}"${check?' checked':''}></label>`:''}
        <h4>${esc(r.title)}</h4><span>${r.action==='both'?'Both':r.action==='later'?'Later · '+stamp(r.returnAt):cap(r.action)}</span></div>
        <small>${esc(s.name)} · v${r.version} · raw #${692+r.id} · ${stamp(r.time)} · observed ${stamp(r.time+60000)}</small>
        <p>${esc(r.text)}</p>
        ${r.name?`<div class="cc-row">${s.kind==='GitHub'?'Current employer':'Watched company'} · <button class="sg-link" data-account="${r.id}">${esc(r.name)}</button> · Long-running agents</div>`:''}
        ${s.kind!=='GitHub'&&r.person&&pending(r)?`<label class="sg-check"><input type="checkbox" data-actor="${r.id}"${r.actor?' checked':''}>${esc(r.person)} · ${esc(r.name)} · Verified</label>`:''}
        ${pending(r)?`<p><strong>Suggested</strong> · ${s.kind==='GitHub'?'Outbound · Matches Long-running agents at the verified employer.':r.name?'Marketing · A company announcement can support a sourced brief.':'Marketing · A public story can support a topic or draft.'}</p>`:`<small>Decision #${102+r.id} · Mike · ${stamp(r.decision)}</small>`}
        ${controls}
        <div class="cc-row">${historyLink(r)}${r.action==='later'?`<button data-route="undo" data-targets="${r.id}">Undo</button><button data-advance="${r.returnAt}">Advance sample clock</button>`:''}</div>
      </article></div>`
  }
  function review(){
    const visible=list(),batch=selected(),groups=new Map()
    for(const r of visible){
      const key=r.name||r.source
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(r)
    }
    const articles=[...groups.values()].map((group,index)=>group.map((r,j)=>item(r,index+j,j?0:group.length)).join('')).join('')
    const metrics=['due','outbound','marketing','Stale','Failed']
    const n=k=>scopes[k]?rows.filter(r=>matches(r,k)).length:src.filter(s=>s.health===k).length
    const overlap=rows.filter(r=>matches(r,'outbound')&&matches(r,'marketing')).length
    return `<div class="sg-review" data-panel="morning-review">
      <div class="sg-metrics">${metrics.map(k=>`<button data-metric="${k}"><strong>${n(k)}</strong>${scopes[k]||k+' sources'}</button>`).join('')}</div>
      <small>${overlap} routed to both today · counted in each destination · ${stamp(ui.now)} Pacific · ${n('No successful check')} without a successful check</small>
      ${n('Failed')?'<div>Some collections failed. <button data-metric="Failed" class="sg-link">Check source errors</button></div>':''}
      <div class="cc-row"><div class="sg-tabs">${tabBar(scopes,'scope',ui.scope)}</div><button data-refresh>Refresh</button><small>J / K to move · X to select</small></div>
      ${notice()}
      ${batch.length?`<div class="sg-banner"><div class="cc-row"><strong>${batch.length} selected</strong><button data-clear>Clear selection</button></div>${choices(batch)}</div>`:''}
      ${articles||'<div class="sg-banner">No observations in this view. <button data-scope="all">All observations</button></div>'}
    </div>`
  }
  function confirmRoute(root,button){
    const key=button.dataset.route
    const batch=(button.dataset.batch?ui.undo:button.dataset.targets.split(',').map(Number)).map(i=>rows[i])
    if(!batch.length||batch.some(r=>key==='undo'?r.used.length:!pending(r)))return
    if(['outbound','both'].includes(key)&&!batch.every(canSend))return
    const dialog=root.querySelector('dialog'),delay=batch[0].delay
    const details=key==='later'?'Returns '+stamp(ui.now+delay*60000):key==='both'?'Create both handoffs together. After either is used you cannot undo.':key==='undo'?'Withdraw all unused handoffs and restore the previous choice.':'Only the observations listed here will change.'
    dialog.innerHTML=`<h3 id="sg-title">${cap(key)} · ${batch.length} observation${batch.length>1?'s':''}</h3><p>${details}</p>
      <ol>${batch.map(r=>`<li>${esc(r.title)} · v${r.version}${r.name?' · '+esc(r.name):''}</li>`).join('')}</ol>
      <div class="cc-row"><button data-cancel>Cancel</button><button class="primary" data-act="confirm-route">Confirm ${cap(key)}</button></div>`
    dialog.querySelector('[data-cancel]').onclick=()=>dialog.close()
    dialog.querySelector('[data-act]').onclick=()=>{
      dialog.close()
      for(const r of batch){
        if(key==='undo')Object.assign(r,r.previous||{action:'due',decision:0},{previous:null})
        else {
          r.previous={action:r.action,decision:r.decision,returnAt:r.returnAt}
          r.action=key
          r.decision=ui.now
          r.returnAt=ui.now+delay*60000
        }
        r.version++
      }
      ui.selected=[]
      ui.scope=key==='undo'?'all':key==='later'?'later':key==='dismiss'?'dismiss':'routed'
      ui.message=key==='undo'?'Previous choice restored.':key==='later'?'Deferred. Advance the clock to return the item to Due.':key==='dismiss'?'Dismissed.':cap(key)+' approved. Open a handoff to use it. Nothing has been sent.'
      ui.undo=key==='undo'?[]:batch.map(r=>r.id)
      paint(root,'.sg-banner')
    }
    dialog.showModal()
  }
  const sourceChoice=(id=0,health='')=>{
    ui.tab='sources'
    ui.filters={...blank(),selected:id,health:health?states.indexOf(health)+1:0}
    ui.editing=null
  }
  const updateSource=(s,event)=>{
    if(event==='test'){ui.message='Test completed against the local sample. No observations were added.';return}
    const h={pause:'Paused',resume:'No successful check',archive:'Archived',restore:'No successful check',retry:'Quiet'}
    if(event==='retry')s.success=s.attempt=ui.now
    else {s.revision++;s.attempt=null;s.success=null}
    s.health=h[event]
    s.log.unshift(stamp(ui.now)+' · '+cap(event)+' · '+s.health)
    ui.message=event==='retry'?'Sample check succeeded. No new items.':s.name+' · '+s.health
    ui.filters={...blank(),selected:s.id}
  }
  function detail(s){
    if(ui.editing!==null){
      const curr=src[ui.editing]
      return `<form class="cc-panel sg-detail" id="sg-source-editor">
        <h3>${curr?'Edit source':'Add source'}</h3><small>Local examples only. The demo will never fetch this address.</small>
        <label>Display name<input required name="display" maxlength="85" value="${esc(curr?.name||'')}"></label>
        <label>Source type<select name="kind">${opts(kinds,kinds.indexOf(curr?.kind))}</select></label>
        <label>Repository or feed<input required name="endpoint" maxlength="155" value="${esc(curr?.endpoint||'')}"></label>
        <div class="cc-row"><button type="submit" class="primary">Save source</button><button type="button" data-close-editor>Cancel</button></div>
      </form>`
    }
    if(!s)return '<div class="cc-panel">No sources match the current filters.</div>'
    const on=active(s),arch=s.health==='Archived'
    const linked=rows.filter(r=>r.source===s.id)
    const actions=[...(on?['Test','Retry']:[]),...(!arch?['Edit']:[]),arch?'Restore':on?'Pause':'Resume',...(!arch?['Archive']:[])]
    return `<div class="cc-panel sg-detail" data-panel="source-detail">
      <div><p class="cc-label">${on?'Active':s.health} · ${s.kind} · Revision ${s.revision}</p><h3>${esc(s.name)}</h3><p>${esc(s.endpoint)}</p></div>
      <dl><dt>Watching since</dt><dd>${stamp(s.since||dt(1))}</dd><dt>Latest attempt</dt><dd>${s.attempt?stamp(s.attempt):'Unknown'}</dd>
      <dt>Last success</dt><dd>${s.success?stamp(s.success):'None recorded this interval'}</dd><dt>Next check</dt><dd>${on?stamp(ui.now+3600000):'On hold'}</dd></dl>
      ${s.health==='Failed'?'<p role="alert">The last sample request timed out. Retry to check again.</p>':''}
      <div class="cc-row">${actions.map(a=>`<button data-source-action="${a.toLowerCase()}" data-id="${s.id}">${a}</button>`).join('')}</div>
      <h4>Evidence & history</h4>${s.log.map(l=>`<small>${esc(l)}</small>`).join('')}
      ${linked.map(r=>`<div class="sg-proof"><button data-observe="${r.id}" class="sg-link">${esc(r.title)}</button><p>${cap(r.action)}</p><small>${stamp(r.time)} · Raw #${692+r.id} · Revision ${r.version}</small></div>`).join('')||'<small>No current observations for this source.</small>'}
    </div>`
  }
  function board(){
    const f=ui.filters
    const filtered=src.filter(s=>(!f.review||attention(s))&&(!f.kind||kinds[f.kind-1]===s.kind)&&(!f.health||(f.health===1?active(s):states[f.health-1]===s.health))&&[s.name,s.kind,s.endpoint,s.health,rows.some(r=>r.source===s.id&&r.name)?'Long-running agents':''].join(' ').toLowerCase().includes(f.search.trim().toLowerCase()))
    const s=filtered.find(s=>s.id===f.selected)||filtered[0]
    return `<div class="sg-board" data-panel="signal-sources">
      <p>Public evidence goes to Morning Review. New campaign and Marketing work needs your choice. Existing outreach keeps its campaign controls.</p>
      <div class="cc-row">
        <button data-act="all-sources" aria-pressed="${!f.review}">All sources · ${src.length}</button>
        <button data-act="review-sources" aria-pressed="${f.review}">Needs review · ${src.filter(attention).length}</button>
        <input type="search" class="source-search" value="${esc(f.search)}" placeholder="Find a source, company, health or campaign" aria-label="Search sources">
        <select data-filter="kind" aria-label="Source type">${opts(['All types',...kinds],f.kind)}</select>
        <select data-filter="health" aria-label="Health">${opts(['All states',...states],f.health)}</select>
        <button class="primary" data-add>+ Add source</button>
      </div>
      <small>Needs review counts active sources with a failed check, no recorded success or a success over 24 hours ago. All times Pacific.</small>
      ${notice()}
      <div class="sg-split">
        <div class="cc-panel sg-list"><div class="sg-row sg-heading"><span>Source</span><span>Health</span><span>Last success</span></div>
          ${filtered.map(v=>`<button data-signal-source="${v.id}" class="sg-row" aria-pressed="${v===s}" data-health="${v.health}"><span><strong>${esc(v.name)}</strong><small>${v.kind}</small></span><span>${v.health==='No successful check'?'Never checked':v.health}</span><span>${v.success?stamp(v.success):'None recorded'}</span></button>`).join('')}
        </div>${detail(s)}
      </div></div>`
  }
  const groupTitles=['Review','Handoffs','Results']
  const columns=[
    ['Sources needing review','Observed items','Reviewed items','Pending items'],
    ['Outbound approvals','Marketing approvals','Blocked deliveries','Failed deliveries'],
    ['Qualifications','Replies','Publications','Tracked engagements']
  ]
  const facts=(sourceId,i,group=ui.group)=>{
    const p=ui.perf
    const inRange=ms=>day(ms)>=p.from&&day(ms)<=p.to
    if(i===0&&group===0)return src.filter(s=>sourceId.includes(s.id)&&attention(s))
    const pool=rows.filter(r=>sourceId.includes(r.source)&&(!p.campaign||r.name))
    if(group===0)return pool.filter(r=>inRange(r.time)&&(i===1||(i===3?pending(r):!pending(r))))
    if(group===1)return pool.filter(r=>inRange(r.time)&&i<2&&receipt(r,['outbound','marketing'][i]))
    const events=[]
    for(const r of pool){
      if(!r.used.includes('outbound'))continue
      const a=cc.snapshot(cc.latest).accounts.find(a=>a.name===r.name)
      for(const event of a?.history||[]){
        if(event.kind!==['qualified','reply'][i]||dt(event.day)<r.decision||!inRange(dt(event.day)))continue
        if(!a.history.some(t=>t.kind==='attempt'&&dt(t.day)>=r.decision&&t.day<=event.day))continue
        events.push({...r,event})
      }
    }
    return events
  }
  function report(){
    const p=ui.perf,group=ui.group,labels=columns[group]
    const sources=src.filter(s=>(!p.channel||s.kind===kinds[p.channel-1])&&(!p.source||p.source===s.id+1))
    const selection=sources.map(s=>s.id)
    const row=s=>`<tr${s?'':' class="sg-total"'}><th scope="row">${s?`<button class="sg-link" data-source="${s.id}">${esc(s.name)}</button>`:'All sources<small>Distinct total</small>'}</th>${labels.map((label,i)=>`<td data-title="${label}"><button data-drill="${i}" data-id="${s?s.id:-1}" aria-label="${esc(s?.name||'All sources')} · ${label}">${facts(s?[s.id]:selection,i).length}</button></td>`).join('')}</tr>`
    const controls=`<form id="sg-perf">
      <label>Channel<select name="channel">${opts(['All channels',...kinds],p.channel)}</select></label>
      <label>Source<select name="source">${opts(['All sources',...src.map(s=>s.name)],p.source)}</select></label>
      <label>Campaign<select name="campaign">${opts(['All campaigns','Long-running agents'],p.campaign)}</select></label>
      <label>From · Pacific<input name="from" type="date" required value="${p.from}"></label>
      <label>Through · Pacific<input name="to" type="date" required value="${p.to}"></label>
      <button type="submit" class="primary">Apply</button><button type="button" data-perf-reset>Reset</button></form>`
    const steps=ui.tour&&columns.flatMap((items,g)=>items.flatMap((label,i)=>facts(selection,i,g).length?[{label,g,i}]:[]))
    const tour=ui.tour?`<aside class="sg-banner sg-evidence" data-panel="signal-walkthrough">
        <h3>Follow a signal</h3><p>Compare each observation with the decision, the handoffs it created and the results recorded against them. These steps only read the sample records.</p>
        <div class="cc-row">${steps.map(({g,i,label})=>`<button data-step="${g}-${i}" aria-pressed="${g===group&&i===ui.drill?.i}">${label}</button>`).join('')||'No evidence in this selection.'}</div>
        <div><button data-end-tour class="sg-link">End walkthrough</button></div></aside>`:`<div><button class="sg-link" data-begin-tour>Start read-only walkthrough</button></div>`
    let body=''
    if(ui.drill){
      const {id,i}=ui.drill
      const details=facts(id===-1?selection:[id],i)
      body=`<div class="sg-evidence" data-panel="signal-evidence">
        <div><button data-back>← Back to comparison</button></div><h3>${labels[i]} · ${details.length} · ${id===-1?'All sources':esc(src[id].name)}</h3>
        ${details.map(r=>group===0&&i===0?`<div class="sg-item"><strong>${esc(r.name)}</strong>${r.health}<div><button data-source="${r.id}">Open source</button></div></div>`:
        `<div class="sg-item" data-fact="${r.id}"><strong>${esc(r.title)}</strong><small>${esc(src[r.source].name)} · ${stamp(r.time)} · ${cap(r.action)}</small><p>${esc(r.event?.text||r.text)}</p><div class="cc-row"><button data-observe="${r.id}">Current review</button>${r.name?`<button data-account="${r.id}">CRM · ${esc(r.name)}</button>`:''}${historyLink(r)}</div></div>`).join('')||'<p>No matching results for this period.</p>'}</div>`
    }else body=`<div class="cc-row">${groupTitles.map((name,i)=>`<button data-group="${i}" aria-pressed="${group===i}">${name}</button>`).join('')}<small>By ${group===2?'outcome':'first observation'} date · Health at refresh</small></div>
      <div class="sg-table" tabindex="0" role="region" aria-label="Source comparison"><table><thead><tr><th>Source</th>${labels.map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${sources.length?(!p.source?row(null):'')+sources.map(row).join(''):'<tr><td colspan="5">No sources in this report.</td></tr>'}</tbody></table></div>
      <small>Select a count to see evidence. Zero means a measured empty set. ${group===2?'The sample links replies and qualifications to campaign activity after a handoff. It has no verified publications or tracked clicks.':''}</small>`
    return `<div class="sg-board" data-panel="signal-performance">${controls}${tour}${notice()}${body}</div>`
  }
  function advance(ms){
    ui.now=Math.max(ui.now,ms)
    for(const r of rows)if(r.action==='later'&&r.returnAt<=ui.now){r.action='due';r.decision=0;r.previous=null;r.version++}
    for(const s of src)if(['Healthy','Quiet'].includes(s.health)&&ui.now-s.success>86400000)s.health='Stale'
    if(day(ui.now)>ui.perf.to)ui.perf.to=day(ui.now)
  }
  function paint(root,selector,scroll=true){
    const tab=ui.tab
    root.innerHTML=`<div class="cc-signals" data-workspace-view="signals" data-active-tab="${tab}">
      <div class="sg-head cc-row"><div><p class="cc-label">Signals</p><h2>${esc(tabs[tab])}</h2></div>
      ${tab!=='review'?`<button data-refresh>${tab==='sources'?'Refresh':'Refresh reports'}</button>`:''}</div>
      <nav class="sg-tabs" aria-label="Signals">${tabBar(tabs,'sg-tab',tab)}</nav>
      ${({review,sources:board,performance:report})[tab]()}
      <dialog class="sg-confirm" aria-labelledby="sg-title"></dialog></div>`
    const app=root.firstElementChild
    const f=ui.filters
    app.onfocusin=e=>{
      const a=e.target.closest('[data-observation]')
      if(a)ui.focus=Number(a.dataset.observation)
    }
    app.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,dialog')||tab!=='review')return
      const key=e.key.toLowerCase(),visible=[...app.querySelectorAll('[data-observation]')].map(el=>rows[el.dataset.observation])
      if(!visible.length||!['j','k','x'].includes(key))return
      e.preventDefault()
      const i=Math.max(0,visible.findIndex(r=>r.id===ui.focus))
      if(key==='x')app.querySelector(`[data-check="${visible[i].id}"]`)?.click()
      else app.querySelector(`[data-observation="${visible[Math.max(0,Math.min(visible.length-1,i+(key==='j'?1:-1)))].id}"]`)?.focus()
    }
    app.onclick=ev=>{
      const b=ev.target.closest('button')
      if(!b||b.disabled||b.closest('dialog')||b.type==='submit'&&b.closest('form'))return
      const d=b.dataset
      let next=''
      if(d.route)return confirmRoute(root,b)
      ui.message='';ui.undo=[]
      if(d.sgTab){ui.tab=d.sgTab;ui.drill=null;ui.tour=false;ui.editing=null;next='[data-sg-tab="'+d.sgTab+'"]'}
      else if(d.scope||d.metric){
        const k=d.scope||d.metric
        if(scopes[k]){ui.scope=k;ui.selected=[];ui.focus=list()[0]?.id;next='[data-scope="'+k+'"]'}
        else {sourceChoice(0,k);next='[data-panel="signal-sources"]'}
      }else if('refresh'in d){
        advance(ui.now+60000)
        ui.message='Updated from the sample records at '+stamp(ui.now)+' Pacific.'
        next='.sg-banner'
      }else if('advance'in d){
        advance(Number(d.advance));ui.scope='due';ui.message='The sample clock advanced to '+stamp(ui.now)+' Pacific.'
        next='.sg-banner'
      }else if('clear'in d)ui.selected=[]
      else if('source'in d){sourceChoice(Number(d.source));next='.sg-detail'}
      else if('account'in d){
        const name=rows[d.account].name
        if(!cc.snapshot().accounts.some(a=>a.name===name))cc.end=cc.latest
        return cc.go('crm',name)
      }else if('observe'in d){ui.tab='review';ui.scope='all';next='[data-observation="'+d.observe+'"]'}
      else if(d.consume){
        const r=rows[d.id],key=d.consume
        if(!receipt(r,key))return
        const input={name:r.name,title:r.title,source:src[r.source].name,text:r.text}
        const opened=r.used.includes(key)
        if(!opened)r.used.push(key)
        if(key==='marketing')return cc.seedTopic(input)
        if(opened)return cc.go('outbound',r.name)
        cc.end=cc.latest
        return cc.queueSignal(input)
      }else if(d.act){
        ui.filters={...blank(),review:d.act==='review-sources'}
        ui.editing=null;next='[data-act="'+d.act+'"]'
      }else if('signalSource'in d){
        f.selected=Number(d.signalSource);ui.editing=null
        next=window.innerWidth<=840?'.sg-detail':'[data-signal-source="'+d.signalSource+'"]'
      }else if('add'in d||d.sourceAction==='edit'){ui.editing='add'in d?-1:Number(d.id);next='[name="display"]'}
      else if('closeEditor'in d)ui.editing=null
      else if(d.sourceAction){
        const s=src[d.id]
        if(d.sourceAction==='archive'){
          const dialog=app.querySelector('dialog')
          dialog.innerHTML=`<h3 id="sg-title">Archive ${esc(s.name)}?</h3><p>The sample will retain earlier observations. New checks will stop.</p><div class="cc-row"><button>Cancel</button><button class="primary">Confirm archive</button></div>`
          dialog.querySelector('button').onclick=()=>dialog.close()
          dialog.querySelector('.primary').onclick=()=>{dialog.close();updateSource(s,'archive');paint(root,'.sg-banner')}
          return dialog.showModal()
        }
        updateSource(s,d.sourceAction)
        next='.sg-banner'
      }else if('beginTour'in d||'step'in d){
        ui.tour=true
        const [group,i]=(d.step||'0-1').split('-').map(Number)
        ui.group=group;ui.drill={id:-1,i}
        next=d.step?'[data-step="'+d.step+'"]':'[data-panel="signal-walkthrough"]'
      }else if('endTour'in d){ui.tour=false;ui.drill=null;next='[data-begin-tour]'}
      else if('group'in d){ui.group=Number(d.group);next='[data-group="'+d.group+'"]'}
      else if('drill'in d){ui.drill={id:Number(d.id),i:Number(d.drill)};next='.sg-evidence'}
      else if('back'in d){ui.tour=false;ui.drill=null;next='.sg-table'}
      else if('perfReset'in d){ui.perf=allPerf();ui.tour=false;ui.drill=null}
      else return
      paint(root,next)
    }
    app.onchange=e=>{
      const t=e.target,d=t.dataset
      if('check'in d){
        const id=Number(d.check)
        ui.selected=t.checked?[...ui.selected,id]:ui.selected.filter(i=>i!==id)
      }else if('actor'in d)rows[d.actor].actor=t.checked
      else if('delay'in d)rows[d.delay].delay=Number(t.value)
      else if('filter'in d){f[d.filter]=Number(t.value);ui.editing=null}
      else return
      const attr=['check','actor','delay','filter'].find(k=>k in d)
      paint(root,'[data-'+attr+'="'+d[attr]+'"]',false)
    }
    const search=app.querySelector('.source-search')
    if(search)search.oninput=()=>{
      f.search=search.value
      const pos=search.selectionStart
      ui.editing=null
      paint(root,'.source-search',false)
      root.querySelector('.source-search').setSelectionRange(pos,pos)
    }
    app.onsubmit=e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.target))
      if(e.target.id==='sg-source-editor'){
        const name=data.display.trim(),endpoint=data.endpoint.trim()
        if(!name||!endpoint){ui.message='Enter a source name and address.';return paint(root,'.sg-banner')}
        const s=src[ui.editing]||{id:src.length,log:[],revision:-1,since:ui.now}
        Object.assign(s,{name,endpoint,kind:kinds[data.kind],revision:s.revision+1,health:'No successful check',success:null,attempt:null})
        s.log.unshift(stamp(ui.now)+' · Saved revision '+s.revision)
        src[s.id]=s;sourceChoice(s.id);ui.message='Source saved locally. Retry to simulate its first check.'
      }else {
        if(data.from>data.to){ui.message='The start must be on or before the end date.';return paint(root,'.sg-banner')}
        ui.message='Report updated for '+data.from+' through '+data.to+' Pacific.'
        ui.perf={...data,channel:Number(data.channel),source:Number(data.source),campaign:Number(data.campaign)}
        ui.drill=null;ui.tour=false
      }
      paint(root,'.sg-banner')
    }
    if(selector){
      const t=app.querySelector(selector)
      if(t){
        if(!t.matches('button,input,select,[tabindex]'))t.tabIndex=-1
        t.focus({preventScroll:true})
        if(scroll)t.scrollIntoView?.({block:'nearest'})
      }
    }
  }
  cc.openSignal=title=>{
    const r=rows.find(r=>r.title===title)
    ui.tab='review';ui.scope='all';ui.message='';ui.undo=[]
    cc.go('signals')
    if(r){
      const t=document.querySelector('[data-observation="'+r.id+'"]')
      t?.focus()
      t?.scrollIntoView?.({block:'center'})
    }
  }
  cc.views.signals=root=>paint(root)
})()
