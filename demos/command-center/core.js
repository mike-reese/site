(() => {
  'use strict'
  const stages = {
    received: 'Inbound Received', engaged: 'Inbound Engaged', identified: 'Identified',
    contacted: 'Contacted', conversation: 'Conversation', discovery_booked: 'Discovery Booked', qualified: 'Qualified',
    trial: 'Evaluating', pricing: 'Pricing Booked', negotiating: 'Negotiating', customer: 'Customer'
  }
  const kinds = {
    identified: ['Found account', 'identified'], received: ['Incoming request', 'received'],
    answer: ['My answer', 'engaged'], attempt: ['Outreach', 'contacted'],
    review: ['Incoming message'], automatic: ['Automatic notice'], reply: ['Reply', 'conversation'],
    booked: ['Discovery Booked', 'discovery_booked'], qualified: ['Discovery call', 'qualified'], offer: ['Credits offered'], issued: ['Credits issued', 'trial'],
    pricing: ['Pricing Booked', 'pricing'], negotiating: ['Budget confirmed', 'negotiating'],
    paid: ['First invoice paid', 'customer']
  }
  const date = d => d ? 'Dec ' + d : 'Nov 30'
  const range = d => date(d - 6) + ' – ' + (d === 6 ? date(d) : d)
  const week = d => 'W' + (49 + Math.floor(d/7))
  const copy = src => JSON.parse(JSON.stringify(src))
  const sum = (rows, key) => rows.reduce((n, row) => n + (row[key] || 0), 0)
  const recent = (day, last) => day > last - 7 && day <= last
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
  const accounts = sampleAccounts.map(({name,contact}) => ({name,contact}))
  const nextWeeks = {
    20: [
      ['Dune Ledger',15,'reply','We spent half the day rechecking a single report. Can we send it over?','Email'],
      ['Velvet Grid',16,'answer','Offered to set up a side-by-side run.','Email'],
      ['Copper Orchard',17,'reply','The release checks are the bottleneck. Can you help?','Email'],
      ['Birch Loom',18,'attempt','Shared a comparison on a long design task.','Email']
    ],
    27: [
      ['Flint Harbor',21,'attempt','Asked which checks cost the most.','Email'],
      ['Flint Harbor',22,'reply','Can you measure errors in our longest review?','Email'],
      ['Quartz Nest',23,'attempt','Shared the overnight test.','Email'],
      ['Velvet Grid',24,'reply','Let’s try a task from our current sprint.','Email']
    ]
  }
  const budget = {6:120000,13:144000,20:176000,27:200000}
  const minutes = {6:360,13:360,20:420,27:420}
  let data, saved, history
  function accountLog(record, end, rows) {
    const {name,contact} = record
    const log = [], prior=new Map()
    let stage
    for (const event of rows) {
      if (event.name !== name || event.day > end) continue
      const [label, next] = kinds[event.kind]
      const before = stage
      stage = next || stage
      const entry={...event,label,before,stage,person:event.person || contact}
      const key=week(entry.day)+' '+entry.person
      if(entry.kind==='attempt') prior.set(key,entry)
      if(entry.kind==='reply'&&prior.has(key)) {
        entry.credit=prior.get(key)
        prior.delete(key)
      }
      log.push(entry)
    }
    if (log.length) return {name,contact,history:log,stage,inbound:log[0].kind === 'received'}
  }
  function measures(records, end) {
    const totals = Object.fromEntries(['Email','LinkedIn','All'].map(key =>
      [key, {attempts:[],people:[],replies:[],waiting:[]}]))
    for (const {history} of records) {
      const people = new Map()
      for (const e of history) {
        if (!recent(e.day, end)) continue
        if (e.kind === 'attempt') {
          const r = people.get(e.person) || {used:new Set()}
          for (const source of [e.channel, 'All']) {
            totals[source].attempts.push(e)
            if (!r.used.has(source)) totals[source].people.push(e)
            r.used.add(source)
          }
          r.last = e
          people.set(e.person, r)
        } else if (e.kind === 'reply') {
          const r = people.get(e.person)
          if (r && !r.reply) {
            e.credit = r.last
            r.reply = e
          }
        }
      }
      for (const {last,reply} of people.values()) {
        for (const source of [last.channel, 'All']) {
          if (reply) totals[source].replies.push(reply)
          else totals[source].waiting.push(last)
        }
      }
    }
    return totals
  }
  function snapshot(end = cc.end) {
    const w = Math.floor(end/7)*7+6
    const {events, jobs, tasks} = saved[w] || data
    const records = accounts.map(a => accountLog(a,end,events)).filter(Boolean)
    const done = tasks.filter(x => recent(x.closed,end))
    const results = jobs.filter(x => recent(x.finished,end))
    const planned = tasks.filter(x => x.day <= end && x.closed == null)
    return {
      accounts: records, totals:measures(records,end),
      tasks:tasks.filter(x => x.day<=end), jobs:jobs.filter(x => x.day<=end),
      work: {
        minutes:sum(done,'minutes'), planned:sum(planned,'estimate'), available:minutes[w] || 0,
        tokens:sum(results,'tokens'), quota:budget[w] || 0, completed:done.length, runs:results.length
      }
    }
  }
  const plans = {
    review: ['Check the reply before the next email',5,'Confirm the reply','reply',false],
    notice: ['Check the connection notice',5,'Dismiss automatic notice','automatic',false],
    identified: ['Prepare an introduction',10,'Log first outreach','attempt',true],
    contacted: ['Share a relevant test',5,'Log follow-up','attempt',true],
    received: ['Answer a product question',10,'Log my answer','answer',false],
    engaged: ['Record the response to setup notes',5,'Log their reply','reply',false],
    conversation: ['Book a discovery call',5,'Book discovery call','booked',false],
    discovery_booked: ['Prepare a discovery call',15,'Record discovery call','qualified',true],
    qualified: ['Offer a trial on their workload',5,'Offer trial credits','offer',false],
    offer: ['Confirm when credits arrive',5,'Record credits issued','issued',false],
    trial: ['Compare the trial with the original run',15,'Book pricing call','pricing',true],
    pricing: ['Discuss pricing and terms',10,'Quote $240 and record terms','negotiating',false],
    negotiating: ['Verify the first invoice',5,'Record $240 payment','paid',false]
  }
  function key(a) {
    const e = a.history.at(-1)
    if (e.kind === 'review') return a.name === 'Tin Grove' ? 'notice' : 'review'
    if (e.kind === 'offer') return 'offer'
    if (e.kind === 'attempt' && e.logged && e.day === cc.latest) {
      const any = a.history.some(r => recent(r.day,cc.latest) && r.kind==='attempt' && !r.logged &&
        !a.history.some(t => t.logged && t.day===cc.latest && t.person===r.person))
      if (!any) return ''
    }
    return a.stage
  }
  const currentTask = (name = cc.selected, end = cc.end) => snapshot(end).tasks.find(t => t.name===name && t.status!=='Done')
  const currentJob = t => t && snapshot().jobs.find(j => j.id === t.job)
  const account = (name = cc.selected) => snapshot().accounts.find(a => a.name===name)
  function plan(a,day) {
    const type = key(a)
    const spec = plans[type]
    if (!spec || data.tasks.some(t => t.name===a.name && t.status !== 'Done')) return
    const [title,estimate,label,kind,agent] = spec
    const priority = ['review','notice','offer','received','conversation','discovery_booked','negotiating'].includes(type) ? 1 : type==='identified' ? 3 : 2
    data.tasks.push({
      id: 'T'+(100+data.tasks.length), name:a.name, day, title, estimate, label, kind, agent, type, priority,
      status:'Open',minutes:0, due:day, origin:a.history.at(-1).text,
      prompt:agent ? brief(a,type) : '', expected: type === 'trial' ? 18000 : type === 'discovery_booked' ? 12000 : 7000
    })
  }
  function brief(a,type) {
    const first = a.history[0].text
    const reply = a.history.findLast(e=>e.kind==='review')?.text || a.history.findLast(e=>e.kind==='reply')?.text || first
    if (type === 'discovery_booked') return 'Prepare two questions about this workload. Use the message and previous outreach. Leave the call and any offer to me. “' + reply + '”'
    if (type === 'trial') return 'Compare total cost per finished run, including retries. Check the test notes before suggesting terms. Do not send a quote.'
    if (type === 'identified') return 'Find one question about this team’s workload. Draft a short introduction. ' + first
    return 'Draft a follow-up with one result the engineer can reproduce. Check for a reply before queuing anything. ' + first
  }
  function output(t) {
    if (t.type === 'discovery_booked') return t.name==='Paper Kite'
      ? 'The reviewer stopped after six hours. Which instruction did it lose first? How much did a finished review cost once you included the retry? Ask for that run as a baseline.'
      : 'Ask where the run first went wrong. Have the team pick one representative task and agree on what counts as finished before comparing cost.'
    if (t.type === 'trial') return 'Same 20 jobs completed. The previous setup used 30 runs at $1 each. The trial used 24 at $1 each. Cost per finished job fell from $1.50 to $1.20. At 200 jobs that comes to $240.'
    if (t.type === 'identified') return 'Which of your longer tasks costs the most to repeat? I can send you a benchmark you can run against your own setup.'
    return 'I ran the same task twice and tracked the first instruction through each summary. Want the script so you can try it on your workload?'
  }
  function receipt(t, opts) {
    const {name,kind} = t
    const original = account(name).history.at(-1)
    const bodies = {
      reply: t.type==='review' ? 'Confirmed the LinkedIn message as a reply. Canceled the follow-up.' : 'We can bring a test case to a call.',
      automatic: 'Classified as an automatic notice. The follow-up stays open.',
      answer: 'Shared setup notes and asked for one representative task.',
      attempt: output(t),
      booked: 'The developer booked a discovery call to discuss the workload.',
      qualified: name==='Paper Kite' ? 'Discovery call confirmed an overnight review that had to start over. Agreed to test the same workload and compare cost per finished review.' : 'Agreed to compare the cost of completing the same job, including retries.',
      offer: 'Offered credits to run the comparison. Waiting for confirmation.',
      issued: 'Confirmed trial credits reached the account. No payment yet.',
      pricing: 'Reviewed the trial results. The buyer booked a pricing call to discuss 200 jobs.',
      negotiating: 'We agreed on $240 for 200 jobs at $1.20 per job. Invoice issued, payment pending.',
      paid: 'The first $240 invoice cleared. The account is now a paying customer.'
    }
    const event = {name,day:cc.latest,kind,text:bodies[kind],taskId:t.id}
    if (kind==='attempt') Object.assign(event,{channel:opts.channel,person:opts.person,logged:true})
    else if (kind==='reply' || kind==='automatic') event.channel=original.channel || 'Email'
    else if (['answer','offer','issued','pricing'].includes(kind)) event.channel='Email'
    if (kind==='paid') event.amount=240
    return event
  }
  function addSeed(row) {
    const {name,day,kind} = row
    data.events.push(row)
    if (['automatic','review','received','reply'].includes(kind)) return
    const labels = {identified:'Research the account',answer:'Answer the inquiry',attempt:'Prepare and check outreach',qualified:'Hold discovery call',offer:'Offer credits',issued:'Confirm credits'}
    const nominal = {identified:10,attempt:10,qualified:30,answer:10,offer:5,issued:5}[kind]
    const t = {id:'T'+(100+data.tasks.length),name,day,title:labels[kind],estimate:nominal,minutes:kind==='attempt'?5:nominal,status:'Done',closed:day,origin:row.text,kind}
    if (kind==='attempt') {
      t.job='J'+(100+data.jobs.length)
      const provider = data.jobs.length % 2 ? 'Antigravity' : 'Codex'
      data.jobs.push({id:t.job,taskId:t.id,name,title:t.title,day,finished:day,provider,status:'Approved',tokens:3500+(data.jobs.length%5)*425,result:row.text,prompt:'Draft a note about the account’s workload. Check the outreach history first.',minutes:3+data.jobs.length%4})
    }
    data.tasks.push(t)
  }
  function openWeek(rows) {
    for (const row of rows) {
      const prior = currentTask(row.name)
      if (prior) {
        const job=currentJob(prior)
        if (job) continue
        Object.assign(prior,{status:'Done',closed:row.day,minutes:0,reason:'Superseded by the new activity.'})
      }
      addSeed(row)
    }
    for (const a of snapshot().accounts) plan(a,Math.max(a.history.at(-1).day,cc.latest-6))
  }
  function start() {
    saved={}; history=[]
    data={tasks:[],jobs:[],events:[]}
    cc.latest = cc.end = 6
    cc.selected='Paper Kite'
    cc.tab='tasks'
    const seed=sampleAccounts.flatMap(({name,events}) => events.map(e=>({...e,name}))).sort((a,b)=>a.day-b.day)
    for (const row of seed.filter(e => e.day<=6)) addSeed(row)
    saved[6]=copy(data)
    cc.latest = cc.end = 13
    openWeek(seed.filter(e => e.day>6))
  }
  function save() {
    history.push({data:copy(data),saved:{...saved},view:cc.view,tab:cc.tab,end:cc.end,latest:cc.latest,selected:cc.selected})
  }
  function activate(name) {
    cc.selected = name
    cc.resetOps?.()
    cc.view='operations'
    cc.tab='tasks'
  }
  function action(name = cc.selected) {
    if (cc.end!==cc.latest) return null
    const t=currentTask(name)
    if (!t) return null
    const a=account(name)
    const job=currentJob(t)
    let detail = ({
      review:'They saw the email. A reply on LinkedIn cancels the next follow-up.',
      notice:'A connection was accepted. Nobody wrote back.',
      conversation:'The developer wants to talk. Book a discovery call to learn about the workload.',
      discovery_booked:'The call is booked. Assign the prep to an agent or handle the call yourself.',
      received:'They wrote first. Your answer counts as inbound work.',
      engaged:'The team responded with a test case.',
      qualified:'The team has a workload to try. An offer alone won’t start the trial.',
      offer:'The credit grant is ready. Confirm it arrived to start the evaluation.',
      trial:'Check the trial against the original workload before quoting a price.',
      pricing:'The meeting is booked. Talk through the trial results and quote a price for the next 200 jobs.',
      negotiating:'The first invoice has cleared in this example. Recording it makes this a customer.',
      identified:'Log the first introduction to this account.',
      contacted:'No reply yet. Check the last message before following up.'
    })[t.type]
    if (job) detail=job.status === 'Review' ? 'The agent returned the work for review.' : job.provider+' has the task. Open Agent Jobs to see the run.'
    const spec = {label:t.label,detail,view:'crm',canIgnore:t.type==='review'}
    if ((t.agent && ['conversation','discovery_booked','trial'].includes(t.type)) || job) {
      spec.view='operations'
      spec.label=job ? 'Open agent job' : 'Open task in Operations'
    }
    if (t.kind === 'attempt') {
      const waiting=snapshot().totals.All.waiting.filter(e=>e.name===name&&!e.logged)
      spec.choices = waiting.length ? [...new Set(waiting.map(e=>e.person))] : [a.contact]
      spec.channel=waiting[0]?.channel || 'Email'
    }
    return spec
  }
  function finish(name=cc.selected,opts={}) {
    const t=currentTask(name)
    if (cc.end !== cc.latest || !t) return
    const job=currentJob(t)
    if (job && job.status!=='Review') return
    const spec=action(name)
    const used = opts.ignore && t.type==='review' ? {...t,kind:'automatic'} : t
    const choice = {person:spec.choices?.includes(opts.person) ? opts.person : spec.choices?.[0], channel:['Email','LinkedIn'].includes(opts.channel) ? opts.channel : spec.channel}
    const event=receipt(used,choice)
    save()
    cc.selected=name
    if (job) job.status='Approved'
    Object.assign(t,{status:'Done',minutes:job?Math.min(t.estimate,5):t.estimate,closed:cc.end,result:event.text})
    data.events.push(event)
    const record=account(name)
    plan(record,cc.latest)
    const next=currentTask(name)
    if (['reply','booked'].includes(event.kind) && next) activate(name)
    else if (cc.view==='operations') cc.tab='tasks'
    cc.notify(event.text + (next ? ' New task · '+next.title+'.' : ''),next ? 'tasks' : 'analytics')
  }
  function act(name=cc.selected,opts={}) {
    const spec=action(name)
    if (!spec) return
    if (spec.view==='operations') return cc.go('operations',name,currentJob(currentTask(name))?'jobs':'tasks')
    finish(name,opts)
  }
  function capacity(end = cc.end) {
    const {jobs,work} = snapshot(end)
    const recentJobs=jobs.filter(j=>recent(j.finished,end))
    const reserved=jobs.filter(j=>['Queued','Running'].includes(j.status))
    return ['Codex','Antigravity'].map((provider,i) => {
      const fraction = i===0 ? .55 : .45
      const used = sum(recentJobs.filter(j=>j.provider===provider),'tokens')
      const pending = sum(reserved.filter(j=>j.provider===provider),'expected')
      const weekly = Math.max(0,Math.round(work.quota*fraction)-used-pending)
      const session = Math.max(0,Math.round(work.quota*(i===0 ? .067 : .275))-pending-sum(recentJobs.filter(j=>j.provider===provider && j.finished===end),'tokens'))
      return {provider,used,pending,weekly,session,left:Math.min(session,weekly)}
    })
  }
  function assign(provider, name=cc.selected) {
    const t=currentTask(name)
    const pool=capacity().find(row=>row.provider===provider)
    if (cc.end!==cc.latest||!t?.agent||t.status!=='Open'||!pool||t.expected>pool.left) return
    save()
    const job={id:'J'+(100+data.jobs.length),taskId:t.id,name:t.name,title:t.title,day:cc.end,provider,status:'Queued',tokens:0,expected:t.expected,prompt:t.prompt}
    data.jobs.push(job)
    t.status='Assigned'
    t.job=job.id
    cc.selected=name
    cc.view='operations'
    cc.tab='jobs'
    cc.notify(job.id+' queued for '+provider+' · '+t.title+'.','jobs')
  }
  function run(name=cc.selected,mode='run') {
    const t=currentTask(name)
    const job=currentJob(t)
    if (cc.end!==cc.latest || !job) return
    if (job.status==='Queued') {
      save()
      job.status='Running'
      cc.notify(job.provider+' picked up '+t.id+'. The task stays open until you review the result.','jobs')
    } else if (job.status==='Running') {
      save()
      Object.assign(job,{status:'Review',finished:cc.end,result:output(t),tokens:Math.trunc(t.expected*.8),minutes:Math.round(t.expected/2000)})
      t.status='Review'
      cc.notify(job.id+' returned a draft for '+name+'. Review the result before you act.','jobs')
    } else if (job.status==='Review' && mode==='return') {
      save()
      job.status='Returned'
      delete t.job
      t.status='Open'
      cc.tab='tasks'
      cc.notify('Returned the draft. Its token use stays on the weekly report.','tasks')
    }
  }
  function advance() {
    if (cc.end!==cc.latest || cc.latest>=27) return
    save()
    saved[cc.end]=copy(data)
    cc.end = cc.latest += 7
    const updates=[]
    for (const [name,day,kind,text,channel] of nextWeeks[cc.end]) {
      const a=account(name)
      if (!a || currentJob(currentTask(name)) || !['identified','contacted','received','engaged'].includes(a.stage)) continue
      if (kind==='answer'&&a.stage!=='received') continue
      if (kind==='reply'&&!['engaged','contacted'].includes(a.stage)&&!updates.some(e=>e.name===name&&e.kind==='attempt')) continue
      updates.push({name,day,kind,text,channel})
    }
    openWeek(updates)
    cc.notify(week(cc.end-7)+' closed. Imported '+updates.length+' new activities for '+week(cc.end)+'. Earlier reports stay fixed.','analytics')
  }
  function prioritize(name, priority, estimate) {
    const t=currentTask(name)
    if (!t || cc.end!==cc.latest || ![1,2,3].includes(priority) || ![5,10,15,30,45,60].includes(estimate)) return
    if (priority===t.priority && estimate===t.estimate) return
    save()
    t.priority=priority
    t.estimate=estimate
    cc.notify(t.title+' now has priority '+priority+' and a '+estimate+' minute estimate.','workload')
  }
  function undo() {
    const last=history.pop()
    if (!last) return
    data=last.data
    saved=last.saved
    for (const k of ['view','tab','end','latest','selected']) cc[k]=last[k]
    cc.notify('Last change undone.')
  }
  const cc=window.cc = {
    stages,date,week,range,esc,snapshot,action,act,finish,planTask:currentTask,job:currentJob,assign,run,account,capacity,advance,start,undo,prioritize,
    mapPlan(end=cc.end){return (saved[end]||data).mapPlan||{}},
    updateMapPlan(plan){
      if(cc.end!==cc.latest)return
      save()
      data.mapPlan=copy(plan)
      const button=document.getElementById('undo')
      if(button)button.disabled=false
    },
    get canUndo(){return history.length>0},
    get weeks(){return [6,13,20,27].filter(d=>d<=cc.latest)},
    views:{},view:'crm',selected:'Paper Kite',end:13,latest:13,tab:'tasks',
    logo:'subconscious.png',wheel:'gtm-flywheel.svg',
    story:document.getElementById('cc-story')?.getAttribute('href') || '/work/subconscious-gtm/',
    ignore(name){ if(action(name)?.canIgnore) finish(name,{ignore:true}) },
    setWeek(end){
      const d=Number(end)
      if (!cc.weeks.includes(d)) return
      cc.end=d
      if (!account()) cc.selected=snapshot().accounts[0].name
      cc.notify(week(cc.end)+(cc.end===cc.latest ? ' is open for changes.' : ' is closed. You can inspect any account.'))
    },
    go(view,name=cc.selected,tab='tasks'){
      if (view==='operations' && cc.view!=='operations') cc.resetOps?.()
      if (view==='crm'&&cc.view!=='crm') cc.resetCrm?.()
      if (cc.views[view]) cc.view=view
      if (account(name)) cc.selected=name
      cc.tab=tab
      cc.draw()
    },
    select(name){if (account(name)) {cc.selected=name;cc.draw()}},
    draw(){},notify(){cc.draw()}
  }
  start()
})()
