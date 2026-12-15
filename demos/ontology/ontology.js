(()=>{
 const get=id=>document.getElementById(id)
 let step=0,stale=false,skip=false,owner=false,index=false,why=false,adopted=false,goal='inspect',changed=false,selected='',label=false
 const tabs=['original','repair','choose']
 const check=(key,txt,state)=>`<label><input type="checkbox" id="on-${key}" ${state?'checked':''}><span>${txt}</span></label>`
 const node=(name,id,text,state)=>`<div class="on-node ${state}"><b>${name}</b><code>${id}</code><span>${text}</span></div>`
 const edge=(yes,which)=>`<div class="on-edge ${yes?'valid':''}"><span>${yes?'↓ indexes':which}</span></div>`
 const score=(n,title,ok,message)=>`<article class="${ok===null?'idle':ok?'pass':'fail'}"><div class="on-caption"><span>0${n} · ${title}</span><strong>${ok===null?'Waiting':ok?'Passed':'Stopped'}</strong></div><p>${message}</p></article>`
 const options=[['session','Session inspector','Read the inputs, outputs, saved change and checks.'],['counts','Count panel','Show the number of calls in the session.'],['dispatch','Dispatch inspector','Inspect the same evidence and launch a new agent.']]
 const full='Purpose, theory of operation, creation rules and the reasons behind them.'
 const evidence='Model input, tool input, tool output, a readback of the saved change and the check results.'
 function go(i){
  step=i
  if(i===1&&!adopted){stale=false;skip=false}
  draw()
  if(get('original').getBoundingClientRect().top<0)get('original').scrollIntoView({block:'start'})
 }
 function draw(){
  const use=step===2,edit=step===1,fix=edit&&owner,hasIndex=fix&&index,complete=hasIndex&&why
  const observed=step===0&&!stale&&!skip
  tabs.forEach((s,i)=>get(s).setAttribute('aria-pressed',String(step===i)))
  get('basis').textContent=observed?'Sept 9 · Recorded':use?'Proposed test · Simulation':edit&&adopted?'Approved · Local simulation':'Private branch · Simulation'
  get('on-count').textContent=use?'2 records read':adopted&&edit?'3 nodes · 2 edges':edit?'2 accepted · 1 proposed':'2 nodes · 0 edges'
  const title=label?'Observer Plus':'Observer'
  let result='',checks='',button='',off=false,controls='',graph='',note=''
  if(!use){
   graph=node('Telos ontology','ontology:telos','An index of the rules agents can use.','root')+
    `<div class="on-branches"><div>${edge(hasIndex,'Missing index') }${node('Ontology foundation','foundation:ontology',fix?'Specifies the type and how to validate its links.':'Describes an ontology. No rule for validating the new link.','')}</div><div>${edge(fix,'Proposed link')}${node('Definition foundation','foundation:definition',edit&&why?'Requires the purpose and the evidence behind each rule.':'A new type can omit its reason for existing.',adopted&&edit?'accepted':'candidate')}</div></div>`
   note=edit?adopted?'The revised ontology indexes both foundations. This copy lasts until reset.':'Dashed boxes are proposals. The original stays intact until you approve the change here.':'I’d asked for the index by itself. The agent followed that instruction. Now I needed it to include the rule that defined it.'
   if(!edit){
    controls=`<p class="eyebrow">The work order</p><h2>Add the Definition to our index.</h2><p>The agent found the index, read both records and proposed a rule. Could Telos check what it was being asked to save?</p><div class="on-controls">${check('stale','Give the agent an out-of-date revision',stale)}${check('skip','Skip the read of the founding rule',skip)}</div>`
    result=stale?'Refresh the context before dispatching this task.':skip?'A search result alone doesn’t prove the agent read the rule.':'The agent read the right material. I hadn’t given Telos a way to validate the new type and its link. Nothing was saved.'
    button=stale||skip?'Restore the recorded inputs':'Try a repair →'
   }else{
    controls=`<p class="eyebrow">Simulated repair</p><h2>Which earlier decision has to change?</h2><p>I traced the proposal back to the first rule the agent relied on. Rebuild its two dependents in order.</p><div class="on-controls">${check('owner','Specify the stored type and how to validate links.',owner)}${check('index','Revise my original request. Index the founding rule too.',index)}${check('why','Require all four sections of a Definition.',why)}</div>`
    result=adopted?'You approved two revised records, one new record and two directed links. Try changing the objective of the next task.':!fix?'The founding rule needs to specify what it can validate.':!index?'The new edge is valid. The original request still leaves the index incomplete.':!why?'A future agent could omit four sections. Require them before approval.':'The branch satisfies the three conditions in this exercise. Review the difference and decide whether to accept it.'
    button=adopted?'Use it on a task →':'Approve this branch'
    off=!complete
   }
   checks=score(1,'Context',!stale,stale?'The supplied revision is stale. I stopped before giving the agent a task.':'The task, profile, revision and governing instructions match the current record.')+
    score(2,'Action',stale?null:!skip,stale?'No agent ran.':skip?'The proposal arrived without the required read of foundation:ontology.':'Discovery → read the index → read its founding rule → submit the proposal.')+
    score(3,'Effect',stale||skip?null:fix,stale||skip?'No proposal is eligible for validation.':fix?'The owner supplies the right type. The proposed link passes. Completeness still needs a separate comparison.':'The stated owner can’t supply this type. Telos can’t validate the edge either.')
   if(edit)controls+=`<p id="on-reference"><b>Reference comparison</b> · ${hasIndex?'Both entries indexed.':'The original index entry is missing.'} ${why?full:'Four sections are still optional.'}</p>`
  }else{
   const inspect=goal==='inspect',best=inspect?'session':'counts'
   graph=node('System definition','system:definition','Pick the smallest change that meets every requirement. Leave agent dispatch for later.','root')+edge(true,'')+node(title,'system:telos',inspect?evidence:'Count tool calls in the session. Do not add inspection or dispatch.','accepted')
   note='The agent reads the system definition and the current objective. A display name is incidental. Change the objective to see which option earns its place.'
   controls=`<p class="eyebrow">Separate selection exercise</p><h2>What should the agent build next?</h2><div class="on-tabs"><button id="on-inspect" aria-pressed="${inspect}">Inspect evidence</button><button id="on-counts" aria-pressed="${!inspect}">Count calls</button></div><div class="on-list">${options.map(([id,n,desc])=>`<button data-option="${id}" aria-pressed="${id===selected}"><strong>${n}</strong><span>${desc}</span></button>`).join('')}</div><div class="on-controls">${check('rename','Rename the panel',label)}${check('changed','Simulate an incorrect saved selection',changed)}</div>`
   const good=selected===best
   const readback=changed?(best==='session'?'counts':'session'):selected
   const selectedName=options.find(x=>x[0]===readback)?.[1]
   const whyPick=!selected?'Pick an implementation to test.':good?'This is the smallest listed change that covers the requirement.':selected==='dispatch'?'Dispatch adds a capability outside the approved scope.':inspect?'A count can’t tell me what an agent saw or changed.':'Inspection adds a capability the system doesn’t need.'
   checks=score(1,'Context',true,'Read the versioned System definition and the current target before choosing.')+score(2,'Action',selected?good:null,whyPick)+score(3,'Effect',good?!changed:null,good?'Read back “'+selectedName+'”. '+(changed?'The saved choice differs from the approved one.':'The saved selection matches the request.'):'Waiting for an eligible choice.')
   result=good&&!changed?(inspect?'The session inspector lets me see why an agent acted. Now switch to counting calls.':'Now the count panel wins. The agent has less work because the objective changed.'):good?'The readback caught a mismatch. I wouldn’t promote this result.':whyPick
   button='Replay from the start'
  }
  get('graph').innerHTML=graph
  get('on-note').textContent=note
  get('on-instructions').innerHTML=controls
  get('on-tests').innerHTML=checks
  get('on-result').textContent=result
  get('on-next').textContent=button
  get('on-next').disabled=off
 }
 function reset(){stale=skip=owner=index=why=adopted=changed=label=false;goal='inspect';selected='';go(0)}
 get('on-reset').onclick=reset
 tabs.forEach((id,i)=>get(id).onclick=()=>go(i))
 get('on-next').onclick=()=>{
  if(!step){if(stale||skip)reset();else go(1)}
  else if(step===1&&adopted)go(2)
  else if(step===1&&owner&&index&&why){adopted=true;draw()}
  else if(step===2)reset()
 }
 get('on-instructions').onchange=event=>{
  const el=event.target,id=el.id,b=el.checked
  if(id==='on-stale')stale=b
  if(id==='on-skip')skip=b
  if(id==='on-owner')owner=b
  if(id==='on-index')index=b
  if(id==='on-why')why=b
  if(id==='on-changed')changed=b
  if(id==='on-rename')label=b
  if(step===1)adopted=false
  draw();get(id)?.focus({preventScroll:true})
 }
 get('on-instructions').onclick=event=>{
  const b=event.target.closest('button')
  if(!b)return
  if(b.dataset.option)selected=b.dataset.option
  else goal=b.id.split('-')[1]
  draw()
  document.querySelector(b.id?'#'+b.id:'[data-option="'+selected+'"]')?.focus({preventScroll:true})
 }
 draw()
})()
