(()=>{
 const cc=window.cc,e=cc.esc
 const tabs={'manual':'Manual Touches','queue':'Queue & Tomorrow','campaigns':'Campaigns','calendar':'Calendar','metrics':'Metrics'}
 const tm=(s)=>s<60?s+'m':Math.floor(s/60)+'h '+s%60+'m'
 const panel=(title,body)=>`<section class="cc-panel"><h3>${title}</h3>${body}</section>`
 const row=(key,value)=>`<div class="ws-row"><span>${key}</span><b>${value}</b></div>`
 const tile=(title,n)=>`<div class="cc-panel"><span class="cc-label">${title}</span><strong>${n}</strong></div>`
 let incoming=[],tab='manual',current='',day=0
 cc.resetOutbound=()=>{incoming=[];tab='manual';current='';day=0}
 cc.queueSignal=data=>{
  if(!incoming.some(x=>x.title===data.title))incoming.unshift({...data})
  current=data.name
  tab='campaigns'
  cc.end=cc.latest
  cc.go('outbound',data.name)
 }
 const acct=(name,action='View CRM')=>`<button class="ws-link" data-ws-crm="${e(name)}">${action} →</button>`
 function attach(el){
  el.addEventListener('click',ev=>{
   const b=ev.target.closest('button')
   if(!b||b.disabled)return
   const d=b.dataset
   if(d.wsCrm)return cc.go('crm',d.wsCrm)
   if(d.wsTask)return cc.go('operations',d.wsTask,'tasks')
   if(d.wsGo)return cc.go(d.wsGo)
   if(d.wsTab)return cc.go('operations',cc.selected,d.wsTab)
   if(d.wsSource)return cc.openSignal(d.wsSource)
   if(d.wsOut){tab=d.wsOut;return cc.draw()}
   if(d.wsName){current=d.wsName;return cc.draw()}
   if(d.wsDay){day=Number(d.wsDay);return cc.draw()}
  })
 }
 cc.views.outbound=root=>{
  const r=cc.snapshot(),a=r.totals.All,queued=r.tasks.filter(x=>x.status!=='Done'&&['identified','contacted'].includes(x.type))
  const signalAccounts=incoming.map(x=>x.name)
  const touches=queued.map(t=>({...t,channel:t.type==='identified'?'LinkedIn':'Email',event:r.accounts.find(x=>x.name===t.name)?.history.at(-1)}))
  const manual=touches.filter(t=>t.channel==='LinkedIn')
  const choices=tab==='manual'?manual:touches
  const target=choices.find(t=>t.name===current)||choices[0]
  const inbox=incoming.map(sig=>panel(e(sig.name)+' · Morning Review',`<p class="cc-label">${e(sig.source)}</p><h4>${e(sig.title)}</h4><p>${e(sig.text)}</p><div class="cc-row"><button data-ws-source="${e(sig.title)}">Source in Signals</button>${acct(sig.name,'Review account')}${queued.some(x=>x.name===sig.name)?`<button class="primary" data-ws-task="${e(sig.name)}">Prepare outreach →</button>`:''}</div>`)).join('')
  const nav=Object.entries(tabs).map(([k,v])=>`<button data-ws-out="${k}" aria-pressed="${k===tab}">${v}</button>`).join('')
  const taskPanel=target?panel(e(target.name),`<div class="cc-label">${target.channel} · ${cc.date(target.due)} · ${target.estimate}m</div><p>${e(target.event.text)}</p>${incoming.filter(x=>x.name===target.name).map(x=>`<p><b>Signal</b> · ${e(x.title)}</p>`).join('')}<p>${e(target.title)}. Read the account history before you record another touch.</p><div class="cc-row">${acct(target.name)}<button class="primary" data-ws-task="${e(target.name)}">Open daily task →</button></div>`):panel('No touches due','<p>Review a new item in Signals, or check the queue for automatic follow-ups.</p><button data-ws-go="signals">Open Signals →</button>')
  const list=panel(tab==='manual'?'Manual Touches':'Queue & Tomorrow',`<p class="cc-label">${choices.length} due · ${tm(choices.reduce((n,t)=>n+t.estimate,0))} estimated</p>${choices.map(t=>`<button class="ws-option" data-ws-name="${e(t.name)}" aria-pressed="${t===target}"><span><b>${e(t.name)}</b>${signalAccounts.includes(t.name)?' · Signal':''}<small>${e(t.title)}</small></span><span>${t.channel}<small>${cc.date(t.due)}</small></span></button>`).join('')||'<p>All caught up.</p>'}${tab==='queue'?'<p>Tomorrow · No additional automated touches scheduled in this sample.</p>':''}`)
  const chart=['All','Email','LinkedIn'].map(ch=>{
   const t=r.totals[ch]
   return panel(ch,row('Attempts',t.attempts.length)+row('People reached',t.people.length)+row('People who replied',t.replies.length)+row('Yet to reply',t.waiting.length))
  }).join('')
  const calendar=Array.from({length:7},(_,i)=>{const d=cc.end-6+i;return {d,events:a.attempts.filter(x=>x.day===d)}})
  const cal=panel('Recorded outreach',`<div class="cc-row">${calendar.map(({d,events},i)=>`<button data-ws-day="${i}" aria-pressed="${i===day}">${cc.date(d)} · ${events.length}</button>`).join('')}</div>${calendar[day].events.map(x=>row(e(x.name)+' · '+e(x.channel),acct(x.name))).join('')||'<p>No attempts that day.</p>'}`)
  const campaigns=panel('Long-running agents',`<p>Teams running agents overnight. Find a failed run, then ask if the team would try the same workload on our API.</p>${row('People reached',a.people.length)}${row('Confirmed replies',a.replies.length)}<div class="cc-row"><button data-ws-out="queue">Inspect the queue</button><button data-ws-go="signals">Review new signals</button></div>`)
  const detail=tab==='metrics'?`<div class="ws-three">${chart}</div><button data-ws-go="analytics">Trace the underlying messages →</button>`:tab==='campaigns'?`<div class="ws-pair">${inbox||panel('From Signals','<p>Review a source in Morning Review and route it to Outbound to see its origin here.</p><button data-ws-go="signals">Open Morning Review →</button>')}${campaigns}</div>`:tab==='calendar'?cal:`<div class="ws-pair">${list}${taskPanel}</div>`
  root.innerHTML=`<div class="ws"><div class="ws-nav"><div><p class="cc-label">Command Center · Outbound</p><h2>Outbound</h2></div><nav class="cc-row" aria-label="Outbound">${nav}</nav></div><div class="ws-four">${tile('Manual touches due',manual.length)}${tile('Queue',queued.length)}${tile('People reached',a.people.length)}${tile('Confirmed replies',a.replies.length)}</div>${detail}</div>`
  attach(root.firstElementChild)
 }
 const jump=(tab,name)=>`<button data-ws-tab="${tab}">${name} →</button>`
 const next=(t)=>`<button data-ws-task="${e(t.name)}" class="ws-option"><span><b>${e(t.title)}</b><small>${e(t.name)} · ${t.status}</small></span><span>P${t.priority} · ${t.estimate}m →</span></button>`
 const ops=(tab,fn)=>cc.views[tab]=root=>{
  const r=cc.snapshot()
  const open=r.tasks.filter(t=>t.status!=='Done').sort((a,b)=>a.priority-b.priority||a.due-b.due)
  const a=r.totals.All,w=r.work
  root.innerHTML=`<div class="ws">${fn(r,open,a,w)}</div>`
  attach(root.firstElementChild)
 }
 ops('morning',(r,open,a,w)=>`<div class="ws-pair">${panel('Morning Updates',`<p>${cc.range(cc.end)} · ${a.people.length} people reached. ${a.replies.length} answered. ${r.accounts.filter(x=>x.stage==='customer').length} paying customers.</p><p>${w.available-w.minutes} minutes left in the week. The open tasks add up to ${w.planned} minutes.</p><div class="cc-row">${jump('workload','Check workload')}<button data-ws-go="signals">Morning Review →</button></div>`)}${panel('Priority work',open.slice(0,4).map(next).join('')||'No pending work.')}</div>`)
 ops('decide',(r,open)=>panel('Needs Decision',open.filter(x=>['review','notice'].includes(x.type)||x.status==='Review').map(next).join('')||'<p>No decisions waiting for review.</p>'+jump('tasks','See daily tasks')))
 ops('factory',(r,open)=>`<div class="ws-pair">${panel('Factory', ['Queued','Running','Review','Returned','Done'].map(v=>row(v,r.jobs.filter(j=>j.status===v).length)).join('')+jump('jobs','Inspect agent jobs'))}${panel('Work ready to delegate',open.filter(t=>t.agent&&t.status==='Open').map(next).join('')||'Nothing waiting for an agent.')}</div>`)
 ops('experiments',(r,open,a)=>`<div class="ws-pair">${panel('Experiments','<p><b>Does an offer to rerun one failed job earn a reply?</b></p><p>Count one person per channel and trace the response to the most recent message. Small samples can suggest the next test. They can’t establish that the new message worked.</p><button data-ws-go="analytics">Inspect the attempts →</button>')}${panel('This week',['Email','LinkedIn'].map(c=>row(c,r.totals[c].replies.length+' replies / '+r.totals[c].people.length+' people')).join('')+'<button data-ws-go="wbr">Open weekly review →</button>')}</div>`)
 ops('projects',(r,open)=>`<div class="ws-pair">${panel('Projects · Outbound',open.filter(t=>t.type==='identified'||t.type==='contacted').map(next).join('')||'All caught up.')}${panel('Projects · Inbound & Closing',open.filter(t=>t.type!=='identified'&&t.type!=='contacted').map(next).join('')||'No buyers waiting.')}</div>`)
 ops('strategy',(r,open,a,w)=>`<div class="ws-pair">${panel('Strategy','<p>Get a developer with a failing run to test it on our API, measure the cost per finished job and earn a paying customer.</p><p>The funnel tells me where a buyer got stuck. The workload tells me how much of that problem I can take on this week.</p><div class="cc-row"><button data-ws-go="analytics">Find the bottleneck →</button>'+jump('workload','Check capacity')+'</div>')}${panel('GTM Flywheel','<img class="ws-wheel" src="'+cc.wheel+'" alt="Results inform new content and introductions. New users generate the next evidence.">')}</div>`)
})()
