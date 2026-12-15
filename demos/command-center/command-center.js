(() => {
  'use strict'
  const cc=window.cc
  const el = id => document.getElementById(id)
  const help = el('cc-help')
  const root = el('cc-page')
  const map = {factory:'Factory',decide:'Needs Decision',morning:'Morning Updates',experiments:'Experiments',projects:'Projects',strategy:'Strategy',map:'Operating Map',signals:'Signals',marketing:'Marketing',outbound:'Outbound',crm:'CRM',operations:'Operations',analytics:'Analytics',wbr:'Weekly business review',tasks:'Daily Tasks',jobs:'Agent Jobs',workload:'Weekly Workload'}
  const getView = name => ['jobs','tasks','workload','map','factory','decide','morning','experiments','projects','strategy'].includes(name) ? 'operations' : name
  const setTour = open => {
    help.setAttribute('aria-expanded',String(open))
    help.textContent = open ? 'Hide guide' : 'How to play'
    el('cc-tour').hidden=!open
  }
  let message='',suggested='',previous=''
  function nav(key,name=cc.selected) {
    setTour(false)
    cc.go(getView(key),name,getView(key)!==key?key:key==='operations'?'map':'tasks')
  }
  function guide() {
    const cold = cc.end!==cc.latest
    const won = cc.account()?.stage==='customer'
    if(cc.view==='signals')return ['Review the source and choose which signals to route to a campaign or a piece of content.','marketing']
    if(cc.view==='marketing')return ['Start with one recording. Make channel-specific drafts, run QA and inspect the approval before a simulated publish.','slice']
    if(cc.view==='outbound')return ['Check the due touches and remaining capacity before you add a prospect.','crm']
    if(cc.view==='operations' && cc.tab==='map')return ['Select a wing to inspect its jobs, daily tasks and build criteria. Unwired items show what still needs to be connected.','tasks']
    if (cold) return [cc.week(cc.end)+' is closed. Select any number or account to inspect the records behind it.','latest']
    if (cc.view==='analytics') return ['Choose a measure to see the tasks, jobs or people behind it. Every update here also changes your weekly review.','wbr']
    if (cc.view==='wbr') return ['Present the week to the team. Change the layout or open a number to see where it came from.','analytics']
    if (won) return [cc.selected+' paid the first invoice. Trace the sale in Analytics or show the team in the weekly business review.','wbr']
    if (cc.view==='operations') {
      if (cc.tab==='workload') return ['Compare your available minutes with the work left. Check both agent limits before you delegate.','tasks']
      if (cc.tab==='jobs') return ['Inspect an agent’s instructions and decide whether to use the result. Only you can move a buyer forward.','workload']
      return ['Each change in the funnel generates the next task. Compare the estimate with your time and the agents’ remaining capacity.','workload']
    }
    if (cc.planTask()?.type==='review') return ['Paper Kite got two emails and wrote back on LinkedIn. Does the developer need a third email? Follow the reply to a paying customer.','tasks']
    return ['Follow '+cc.selected+' from first contact to the first paid invoice. Each step updates Operations and the weekly numbers.','analytics']
  }
  cc.draw = () => {
    const key=cc.view==='operations' ? cc.tab : cc.view
    const activeWasInside=root.contains(document.activeElement)
    const changed=previous !== key
    const first=!previous
    previous=key
    el('cc-state').textContent='Sample data'
    for(const id of ['week','cc-next','undo'])el(id).hidden=['signals','marketing'].includes(cc.view)
    const period=el('week')
    period.replaceChildren(...cc.weeks.map(d=>new Option(cc.week(d)+' · '+cc.range(d)+(d===cc.latest?'':' · Closed'),d,false,d===cc.end)))
    const older=cc.end!==cc.latest
    el('cc-next').textContent=older?'Latest week →':cc.end===27?'Last week':'Next week →'
    el('cc-next').disabled=!older&&cc.end===27
    el('cc-next').title=older?'Go back to the open week':'Freeze this report and import the next week’s activity'
    el('undo').disabled=!cc.canUndo
    for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed',String(b.dataset.view===cc.view))
    const [hint,next]=message?[message,suggested]:guide()
    el('cc-info').textContent=hint
    const button=el('cc-shortcut')
    button.hidden=!next || next===key || (next==='tasks'&&key==='crm'&&cc.planTask()?.type==='review')
    button.textContent=(next==='latest'?'Go to '+cc.week(cc.latest):next==='slice'?'Slice a recording':map[next]||'')+' →'
    button.onclick=()=>next==='slice'?cc.openMarketing('slice'):next==='latest'?cc.setWeek(cc.latest):nav(next)
    message='';suggested=''
    root.replaceChildren()
    cc.views[cc.view](root)
    if (!first && (activeWasInside || changed)) {
      if (document.activeElement===document.body) {
        const target=root.querySelector('[data-ops-focus]') || root
        target.focus({preventScroll:true})
      }
      if (window.scrollY>el('cc-guide').offsetTop || changed && window.innerWidth<720) el('cc-guide').scrollIntoView({block:'start'})
    }
    if (location.hash.slice(1)!==key && (!first || location.hash)) {
      try {history.replaceState(null,'','#'+key)} catch {}
    }
  }
  cc.notify=(msg,next='')=>{message=msg;suggested=next;cc.draw()}
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>nav(b.dataset.view))
  document.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>nav(b.dataset.tour))
  help.onclick=()=>setTour(el('cc-tour').hidden)
  el('cc-start').onclick=()=>{cc.end=cc.latest;cc.resetCrm?.();nav('crm','Paper Kite')}
  el('cc-next').onclick=()=>cc.end!==cc.latest?cc.setWeek(cc.latest):cc.advance()
  el('week').onchange=e=>cc.setWeek(e.target.value)
  el('undo').onclick=()=>cc.undo()
  el('reset').onclick=()=>{
    cc.start()
    cc.resetCrm?.()
    cc.resetAnalytics?.()
    cc.resetOps?.()
    cc.resetMap?.()
    cc.resetMarketing?.()
    cc.resetSignals?.()
    cc.resetWorkload?.()
    cc.resetOutbound?.()
    nav('crm','Paper Kite')
  }
  function followHash(){
    const key=location.hash.slice(1)
    if (key==='slice'&&cc.openMarketing)cc.openMarketing('slice')
    else if (Object.hasOwn(map,key)) nav(key)
    else if (!previous) cc.draw()
  }
  window.addEventListener('hashchange',followHash)
  followHash()
})()
