(() => {
  'use strict'
  const cc = window.cc
  const esc = cc.esc
  const tabs = {
    plan: ['Plan & Schedule', 'Compare results by topic and source, edit slices and schedule posts.', 'Check the test posts and their schedule.'],
    research: ['Research & Signals', 'Review evidence, group signals and draft a series for Workshop.', 'Trace the source back to its topic and signals.'],
    workshop: ['Workshop', 'Turn a recording, article or brief into a series. Edit and schedule each post here.', 'Check the source and edit the platform drafts.'],
    media: ['Media Studio', 'Prepare footage, clips and visual assets for your posts.', 'Preview the media attached to this source.'],
    vault: ['Vault', 'Find and edit reusable hooks, clips, calls to action and supporting material.', 'Review the test patterns and calls to action.'],
    publishing: ['Publishing', 'Review bundles, follow launch waves and verify published posts.', 'Review the bundle at Gate 2 to unlock the Publish Gate.']
  }
  const stages = ['research', 'brief', 'gate1_claim', 'anchor_draft', 'reslice', 'media_produce', 'qa_gate', 'gate2_approve']
  const statuses = {idea:'Idea', drafting:'Drafting', qa:'QA', banked:'Banked', approved:'Approved', scheduled:'Scheduled', published:'Published', archived:'Archived'}
  const pillars = {
    p1_benchmark_cost:'P1 Benchmark & Cost', p2_context_economics:'P2 Context Economics',
    p3_long_running_use_cases:'P3 Long-Running Use Cases', p4_security_drop_in:'P4 Security & Drop-In',
    p5_customer_stories:'P5 Customer Stories', personal_practitioner:'Personal Practitioner', virality_bet:'Virality Bet'
  }
  const formats = {
    blog_mdx:['Blog · MDX','mdx',120000,'blog'],
    community_seed:['Direct Community Seeding','manual',8000],
    email_newsletter:['Email Newsletter','api',100000,'newsletter'],
    hacker_news:['Hacker News','manual',2000],
    landing_page_mdx:['Campaign Landing · MDX','mdx',120000,'landing page'],
    linkedin_company:['LinkedIn Company','api',3000],
    linkedin_personal:['LinkedIn Personal','api',3000],
    product_hunt:['Product Hunt','manual',260],
    reddit:['Reddit','manual',40000],
    substack:['Substack Syndication','manual',100000,'article'],
    x_article:['X Article','manual',100000,'article'],
    x_post:['X Post','api',280],
    x_thread:['X Thread','api',280,'thread'],
    x_video:['X Vertical Video','api',280,'video'],
    youtube_long:['YouTube Long-Form Video','api',5000,'video'],
    youtube_short:['YouTube Shorts','api',5000,'video']
  }
  const channels = Object.fromEntries(Object.entries(formats).map(([k,v])=>[k,v[0]]))
  const starts = {slice:'Slice Existing Source',write:'Write New Source',quick:'Quick Standalone Post'}
  const recipes = {standard_1_to_n:'One per platform',blog_report:'Blog or report',video_full:'Recording highlights',launch_wave:'Launch announcement'}
  const origins = {url:'URL',upload:'Upload',recording:'Recording',brief:'Brief',existing:'Saved source'}
  const placements = {in_body:'In body',first_comment:'First comment',thread_reply:'Thread reply'}
  const roles = {hook:'Hook',meat:'Meat',cta:'CTA'}
  const mediaKinds = {...roles,proof_clip:'Proof clip',visual:'Brand visual'}
  const publishTabs = {approvals:'Needs Approval',schedule:'Schedule & Waves',manual:'Manual Packets',accounts:'Accounts & Controls'}
  const counters = {impressions:'Impressions',clicks:'Clicks',comments:'Comments',likes:'Likes',shares:'Shares',quote_count:'Quotes',video_views:'Video views',views_3s:'3s views',thruplays_or_hold:'Thruplays',email_sent:'Emails sent',email_opens:'Email opens',email_clicks:'Email clicks',search_clicks:'Search clicks',search_impressions:'Search impressions'}
  const primaryCounters = Object.keys(counters).slice(0,5)
  const today = '2026-12-15'
  const sample = {
    id:'f79269da226c621670270a59292fad7fd83659c40c7b00eab98d8cda2d5c786d',
    url:'marketing-demo.mp4',name:'marketing-demo.mp4',duration:6,fixture:true,
    text:'Test your assumptions first. Compare real customer interviews. Try this exercise today. Capture differences in responses. Plan your next experiment.'
  }
  const defaultPillar = 'p5_customer_stories'
  const fixtureTargets = ['blog_mdx','email_newsletter','hacker_news','linkedin_personal','x_post']
  const initialTargets = ['blog_mdx','email_newsletter','linkedin_personal','x_post','youtube_short']
  const demoPatterns = [
    ['h-smoke-handoff','hook','Smoke test · Question','Which context belongs in a handoff?'],
    ['m-smoke-handoff','meat','Smoke test · Checklist','Keep the decision, one source and one open question.'],
    ['c-smoke-handoff','cta','Smoke test · Next step','Read the handoff checklist.'],
    ['h-studio-highlight','hook','What changed in the last run?','What changed in the last run?'],
    ['h-interview','hook','Open the interview','Which customer interviews changed your mind?'],
    ['m-interview','meat','Compare the notes','Replay one interview and compare the claims with the recording.'],
    ['c-interview','cta','Practice','Try the interview exercise.']
  ]
  const seededPosts = [
    ['What changed in the last run?',{}],['Comparison article 1',{impressions:157}],
    ['Comparison article 2',{impressions:172}],['A single comment',{comments:1}],['Reschedule this post',{}]
  ]
  const slug = str => str.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,54).replace(/^-+|-+$/g,'') || 'draft'
  const paragraph = str => String(str).replace(/\s+/g,' ').trim()
  const head = (str,limit) => str.length > limit ? str.slice(0,limit-1).trimEnd()+'…' : str
  const dayAt = (day,n) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
  const dayLabel = day => new Date(day).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  const props = obj => Object.entries(obj).map(([k,v]) => v==null ? '' : ` ${k}="${esc(v)}"`).join('')
  const disabled = value => value ? ' disabled' : ''
  const pressed = value => ` aria-pressed="${!!value}"`
  const checked = value => value ? ' checked' : ''
  const selected = value => value ? ' selected' : ''
  const opts = (choices,value) => Object.entries(choices).map(([k,t])=>`<option value="${esc(k)}"${selected(k===String(value))}>${esc(t)}</option>`).join('')
  const select = (name,choices,value,label,extra='') => `<select name="${name}" aria-label="${esc(label)}"${extra}>${opts(choices,value)}</select>`
  const button = (act,name,extra='',style='') => `<button type="button" data-act="${act}" class="ops-btn ${style}"${extra}>${name}</button>`
  const primary = (act,name,extra='') => button(act,name,extra,'primary')
  const accent = (act,name,extra='') => button(act,name,extra,'accent')
  const toggleButtons = (attr,choices,value,act=attr) => Object.entries(choices).map(([k,t])=>button(act,esc(t),props({['data-'+attr]:k})+pressed(String(value)===k))).join('')
  const pill = (label,color='',extra='') => `<span class="mk-pill ${color}"${extra}>${esc(label)}</span>`
  const label = (name,content) => `<label>${name}${content}</label>`
  const input = (name,value,extra='') => `<input name="${name}" value="${esc(value??'')}"${extra}>`
  const area = (name,value,rows=2,extra='') => `<textarea rows="${rows}" name="${name}"${extra}>${esc(value??'')}</textarea>`
  const check = (name,value,text,extra='') => `<label class="ws-check"><input type="checkbox" name="${name}"${checked(value)}${extra}>${text}</label>`
  const pair = (first,second) => `<div class="ws-pair">${first}${second}</div>`
  const empty = text => `<p class="ops-muted">${text}</p>`
  const kv = pairs => `<dl class="mk-kv">${pairs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`
  const list = values => values.map(esc).join(' · ')
  const json = obj => esc(JSON.stringify(obj,null,2))
  const platform = code => channels[code] || 'Source'
  const placementFor = code => code.startsWith('linkedin_') ? 'first_comment' : ['x_post','x_thread','x_video'].includes(code) ? 'thread_reply' : 'in_body'
  const isReply = copy => ['first_comment','thread_reply'].includes(copy.placement)
  const tracked = (platform,key) => 'https://studio.example/trial?utm_source='+platform+'&utm_content='+key
  const idOptions = (items,fn) => Object.fromEntries(items.map(x=>[x.id,fn(x)]))
  const sourceKeys = () => idOptions(bundles(),b=>b.assets[0].copy.hook+' · #'+b.id)
  const activeTopic = () => s.topics.find(t=>t.id===s.research.topic)
  const bundles = () => s.bundles.filter(b=>!b.archived)
  const owner = id => bundles().find(b=>b.assets.some(a=>a.id===Number(id)))
  const bundleById = id => bundles().find(b=>b.id===Number(id))
  const currentBundle = () => bundleById(s.ws.bundle)
  const activeBundle = () => bundleById(s.smoke)
  const queue = () => bundles().filter(b=>b.sent&&!b.approval)
  const selectedDraft = b => b.assets.find(a=>a.id===s.ws.asset) || b.assets[1] || b.assets[0]
  const edited = a => s.edits[a.id] || a.copy
  const sha = async value => {
    const data = new TextEncoder().encode(value)
    const bytes = await window.crypto.subtle.digest('SHA-256',data)
    return Array.from(new Uint8Array(bytes),c=>c.toString(16).padStart(2,'0')).join('')
  }
  function hashVersion(record,value) {
    record.hash = ''
    if (window.crypto?.subtle && typeof TextEncoder!=='undefined') {
      sha(value).then(digest=>{
        record.hash = digest
        if (!host?.isConnected) return
        for (const el of host.querySelectorAll('[data-version-key="'+record.id+'"]')) {
          el.textContent=digest.slice(0,Number(el.dataset.length)||64)
          if(el.hasAttribute('data-approval-hash')) {
            el.dataset.approvalHash=digest
            if(el.parentElement.hasAttribute('data-gate2-receipt')) el.parentElement.dataset.gate2Receipt=digest
          }
        }
      })
    } else record.hash='v'+record.id
  }
  function digest(record,length=64,attr='') {
    return `<code data-version-key="${record.id}" data-length="${length}"${attr}>${esc(record.hash.slice(0,length)||'…')}</code>`
  }
  function snapshot(copy) {
    const v={id:++s.version,copy:{...copy}}
    hashVersion(v,JSON.stringify(v.copy))
    return v
  }
  function newPattern(key,role,title,text,origin='Operator') {
    return {key,role,title,text,origin,versions:[{title,text}],retired:false}
  }
  function initialCopy(fields={}) {
    return {hook:'',meat:'',cta:'',comment:'',placement:'in_body',pillar:defaultPillar,mode:'nurture',
      when:'',media:'',summary:'',evidence:'',...fields}
  }
  function initial() {
    return {
      tab:'plan',smoke:null,review:null,drawer:null,asset:5,job:1,signal:3,topic:1,receipt:1,version:0,
      bundles:[],tasks:[],edits:{},patterns:demoPatterns.map(p=>newPattern(...p)),history:[],
      readings:[{id:1,source:'x_metrics_poll',counts:{impressions:832,comments:7,clicks:33,likes:21,shares:5}}],
      posts:seededPosts.map(([hook,metrics],i)=>({id:i+1,hook,metrics,platform:'x_article',pillar:i?'personal_practitioner':'p2_context_economics',
        key:['studio-highlight','studio-peer-0','studio-peer-1','studio-partial','studio-drag'][i],when:(i===4?'2026-12-16':'2026-12-14')+'T10:15',
        status:i===4?'drafting':'published',locked:i!==4})),
      plan:{mode:'sheet',search:'',status:'',platform:'',filters:false,waves:false,folded:[],sort:'when',dir:1,day:today,month:false,rail:true},
      research:{view:'0',input:'',pillar:'p1_benchmark_cost',role:'hook',breaking:false,grouping:'trending_topic',
        group:'',topic:1,status:'New',selected:[],only:false,stream:'',timing:'',filter:'',synced:[],indexed:[],latest:0},
      topics:[{id:1,title:'Customer interviews',ids:[1,2,3],kind:'trending_topic'}],
      signals:['Compare real customer interviews.','What changes between the recording and the notes?','Try the exercise before writing the brief.'].map((text,i)=>({
        id:i+1,title:['Review a recording','Interview notes','Team exercise'][i],source:['VoC','Loop','Trends'][i],text,
        pillar:defaultPillar,role:['hook','meat','cta'][i],status:'New',breaking:i===1})),
      ws:{path:'edit',origin:'recording',inspect:false,bundle:0,asset:0,recipe:'video_full',variants:1,targets:[...initialTargets],generate:true,
        picker:'',pins:[],editorial:'Give founders a concrete exercise for reviewing customer interviews.',
        sources:{recording:{title:'Customer interviews',text:sample.text,published:true,recording:sample.id},
          brief:{title:'',text:'',published:false},upload:{title:'',text:'',published:false},url:{title:'',url:'',text:'',published:true},existing:{}},
        pillar:defaultPillar,mode:'nurture',quickPlatform:'linkedin_personal',
        quick:initialCopy({placement:'first_comment'}),write:initialCopy(),slug:''},
      publish:{view:'approvals',filter:'all',channel:'',wave:'',paused:false,closed:false,metrics:false},
      vault:{shelf:'pattern_skill',filter:'active',kind:'',search:''},
      media:{mode:'chop',sources:[{...sample}],source:sample.id,assets:[],start:0,end:6,anchor:0,checked:[],transcribed:[],found:[],
        role:'proof_clip',slots:{},output:'',status:'',shape:'9:16',folder:'Inbox',composition:'BenchmarkCard',
        brand:{tag:'Proof',calloutStat:'3 clips',quote:'Test your assumptions first.',attribution:'Workshop demo'},rendered:null}
    }
  }
  let s=initial()
  let host, noticeTimer, returnTo, dragId
  const record = (type,detail) => {
    const entry={id:++s.receipt,type,...detail}
    s.history.push(entry)
    return entry.id
  }
  const getSource = id => s.media.sources.find(x=>x.id===id)
  const getOutput = id => s.media.assets.find(x=>x.id===id)
  const pinsFor = keys => keys.map(key=>s.patterns.find(p=>p.key===key)).filter(p=>p&&!p.retired).map(p=>({
    key:p.key,role:p.role,title:p.title,text:p.text,revision:p.versions.length,origin:p.origin
  }))
  const pinList = pins => pins.length ? `<ul class="ws-pins">${pins.map(p=>`<li><strong>${roles[p.role]} · ${p.role==='meat'?'Format':'Pattern'}</strong><span>${esc(p.title)}</span><small>${esc(p.key)} · Revision ${p.revision} · ${esc(p.origin)}</small></li>`).join('')}</ul>` : empty('No stored patterns attached.')
  const bundleVersion = b => b.assets.map(a=>a.saved.id).join('/')+'/'+b.claim.id
  function changeClaim(b) {
    const a=b.assets[0]
    b.claim=snapshot({title:a.copy.hook,body:a.copy.meat,summary:a.copy.summary,evidence:a.copy.evidence,pillar:a.copy.pillar,signals:b.signals})
    b.clearance='pending'
  }
  function newAsset(platform,key,fields,options={}) {
    const copy=initialCopy({placement:placementFor(platform),...fields})
    const saved=snapshot(copy)
    return {id:++s.asset,key,platform,pins:[],copy:saved.copy,saved,versions:[saved],...options}
  }
  function post(a,c=a.copy) {
    const hook=c.hook.trim()
    let body=c.meat.trim()
    if(hook && !body.startsWith(hook+'\n') && body!==hook) body=[hook,body].filter(Boolean).join('\n\n')
    if(c.placement==='in_body'&&c.cta.trim()) {
      const cta=c.cta.trim()
      body+='\n\n'+cta+(/https?:\/\//i.test(cta)?'':' '+tracked(a.platform,a.key))
    }
    return body
  }
  function setPlacement(a,c,next) {
    if (next===c.placement) return
    const link=tracked(a.platform,a.key)
    if(next==='in_body') {
      if(c.comment && !c.comment.startsWith(c.cta+' ')) c.cta=c.comment.replace(link,'').trim()
      c.comment=''
    } else if(!isReply(c)) c.comment=(c.cta.trim()+' '+link).trim()
    c.placement=next
  }
  function patchCopy(a,copy,name,value) {
    if(name==='cta_placement') return setPlacement(a,copy,value)
    if(name==='cta' && isReply(copy)) {
      const link=tracked(a.platform,a.key)
      if(!copy.comment || copy.comment===(copy.cta.trim()+' '+link).trim()) copy.comment=(value.trim()+' '+link).trim()
    }
    copy[({body:'meat',cta_comment_text:'comment',first_comment:'comment',schedule:'when',mdx:'meat',title:'hook'})[name]||name]=value
  }
  function sampleDraft(platform,title,text,v,pins,editorial) {
    const field=paragraph(text)
    const subject=head(title,54)
    const lead=head(field.split(/(?<=[.!?])\s/)[v%Math.max(1,field.split(/(?<=[.!?])\s/).length)]||field,120)
    const phrase = subject[0]?.toLowerCase()+subject.slice(1).replace(/[?.!]$/,'')
    const alternate = ['What changed with '+phrase+'?', 'A field note on '+phrase, 'How we tested '+phrase+'.', 'What the trace reveals about '+phrase+'.', 'Why does '+phrase+' matter?']
    const opening={blog_mdx:4,linkedin_personal:2,hacker_news:1,x_post:3,email_newsletter:0}[platform] ?? Object.keys(formats).indexOf(platform)%5
    const interview=field===sample.text
    const interviewHooks=['What five interviews taught us about setup','Do your users need a faster setup flow?','Three of five users wanted to save their place.','We were timing the wrong step.','What interrupted setup?']
    const hook = pins.find(p=>p.role==='hook')?.text || (interview?interviewHooks:alternate)[(opening+v)%alternate.length]
    const practical = /exercise|practice|try/i.test(editorial)
    const example='Two people asked for speed. Three wanted to pick up where they left off. Our next test will let them save their progress.'
    let meat = pins.find(p=>p.role==='meat')?.text || (interview?example:practical?'Replay the recording. Compare what you wrote with the original words.':'Keep one source beside the decision it supports.')
    const cta = pins.find(p=>p.role==='cta')?.text || (practical?'Try the interview exercise.':'Read the full field notes.')
    if(interview&&!pins.some(p=>p.role==='meat')) {
      if(formats[platform][1]==='mdx'||['x_article','substack'].includes(platform)) {
        meat='## What did people ask for?\n'+example+'\n\n## Interview notes\n"I lose my place when I leave."\n\n## Try this exercise\nList your prediction first. Listen back to each answer and tally what changed.'
      } else if(platform==='email_newsletter') {
        meat='We expected all five people to want faster setup. One answer stood out. "I lose my place when I leave."\n\n'+example
      } else if(platform==='hacker_news'||platform==='reddit') {
        meat=example+'\n\nHow do you test an interrupted setup flow?'
      } else if(platform==='linkedin_personal') {
        meat='We had planned to cut the number of steps. Then we heard, "I lose my place when I leave."\n\n'+example
      } else if(platform==='youtube_short') meat=sample.text
    } else if(formats[platform][1]==='mdx'||['x_article','substack'].includes(platform)) {
      meat='## What did we learn?\n'+head(field,420)+'\n\n## Evidence\n'+meat
    } else if(platform.startsWith('x_')||platform==='product_hunt') {
      meat=head(lead,58)+'\n\n'+head(meat,68)
    } else if(platform==='email_newsletter') {
      meat=lead+'\n\nThis week, compare two accounts of the same conversation.\n\n'+meat
    } else if(platform==='hacker_news' || platform==='reddit') {
      meat=lead+'\n\n'+meat+' What would you keep from the source?'
    } else meat=lead+'\n\n'+meat
    return {hook,meat,cta}
  }
  function makeBundle({title,text,origin='brief',source='',pillar=defaultPillar,mode='nurture',already=false,targets=[],variants=1,
    pins=[],generate=false,editorial='',topic=null,recording='',anchorPlatform='',anchorCopy={},anchorKey='',scheduled='',smoke=false}) {
    const key=slug(anchorKey || title)+'-'+(s.asset+1)
    const root=newAsset(anchorPlatform,key,{hook:title,meat:text,pillar,mode,evidence:source,when:scheduled,...anchorCopy},{already,pins:pinsFor(pins)})
    const b={id:root.id,key,origin,topic:topic?.id||0,signals:[...(topic?.ids||[])],recording,editorial,assets:[root],jobs:[],sent:false,approval:null,version:1,events:[],smoke}
    const start=record(targets.length?'slice_1_to_n':'anchor_draft',{bundle:b.id,targets,variants})
    for(const platform of targets) {
      for(let i=0;i<variants;i++) {
        const id=key+'-'+platform.replaceAll('_','-')+(variants>1?'-'+(i+1):'')
        const chosen=pinsFor(pins)
        const draft=sampleDraft(platform,title,text,i,chosen,editorial)
        if(generate) {
          for(const role of Object.keys(roles)) {
            const name=role[0]+'-generated-'+(s.asset+1)
            const fresh=sampleDraft(platform,title,text,i,[],editorial)[role]
            s.patterns.push(newPattern(name,role,head(fresh,62),fresh,'Model'))
            chosen.push({...pinsFor([name])[0],run:start})
          }
        }
        const p=smoke && platform==='hacker_news' ? 'first_comment' : placementFor(platform)
        const d=newAsset(platform,id,{...draft,pillar,mode,placement:p,when:scheduled,
          comment:p==='in_body'?'':draft.cta+' '+tracked(platform,id)},{pins:chosen})
        b.assets.push(d)
      }
    }
    changeClaim(b)
    if(smoke || (already&&recording===sample.id)) b.clearance='cleared'
    b.events.push({action:'Drafted',id:start,version:bundleVersion(b)})
    s.bundles.unshift(b)
    return b
  }
  function starter() {
    if (currentBundle()) return currentBundle()
    const b=bundles()[0]||makeBundle({title:'Customer interviews',text:sample.text,source:'recording:'+sample.id,recording:sample.id,
      origin:'recording',already:true,targets:fixtureTargets,generate:true,editorial:s.ws.editorial})
    s.ws.bundle=b.id
    s.ws.asset=b.assets.find(a=>a.platform==='linkedin_personal')?.id || (b.assets[1]||b.assets[0]).id
    return b
  }
  function smokeBundle() {
    const title='Which context belongs in a handoff?'
    const text='Keep the decision, one source and one open question. Include the original recording so the next person can check the notes.'
    const b=makeBundle({title,text,source:'recording:'+sample.id,recording:sample.id,topic:s.topics[0],
      targets:['x_post','blog_mdx','hacker_news'],pins:['h-smoke-handoff','m-smoke-handoff','c-smoke-handoff'],
      anchorPlatform:'linkedin_personal',anchorKey:'smoke',scheduled:'2026-12-15T12:08',smoke:true,
      anchorCopy:{cta:'Read the handoff checklist.',comment:'Read the handoff checklist. '+tracked('linkedin_personal','smoke-'+(s.asset+1))}})
    b.sent=true
    return b
  }

  const badVocabulary=/\b(?:additionally|boasts|crucial|delv(?:e|es|ing)|enhanc(?:e|ed|es|ing)|foster(?:s|ing)?|landscape|leverag(?:e|ed|es|ing)|pivotal|revolutionary|seamless(?:ly)?|showcas(?:e|es|ing)|tapestry|testament|underscor(?:e|es|ing)|utiliz(?:e|ed|es|ing)|vibrant)\b/i
  const languageChecks=[
    ['unslop_rule_13_dash',/[\u2013\u2014]/,'Replace the long dash.'],
    ['unslop_rule_19_smart_quotes',/[\u2018-\u201d]/,'Use straight quotes.'],
    ['unslop_rule_18_emoji',/\p{Extended_Pictographic}/u,'Remove decorative emoji.'],
    ['unslop_rule_13_spaced_hyphen',/\s-\s/,'Replace the spaced hyphen.'],
    ['unslop_rule_8_filler_opener',/^(?:in today's fast-paced|in today's rapidly evolving|in an era of|as we navigate|it(?:'s| is) no secret that|here's the thing:|let's dive in)/im,'Open with the evidence.'],
    ['unslop_rule_7_banned_word',badVocabulary,'Replace the filler word.'],
    ['unslop_rule_8_filler_phrase',/\b(?:serves as|stands as|in order to|it is important to note|i hope this helps|let me know if)\b/i,'Remove the filler phrase.']
  ]
  function findings(b,a) {
    const c=a.copy, main=post(a), reply=isReply(c)?c.comment:''
    const out=[]
    const add=(code,ok,detail,level='fail')=>out.push({code,severity:ok?'pass':level,detail})
    if(a.already) {
      add('qa_already_published_anchor',true,'Already published. Excluded from the queue.')
      return out
    }
    const full=[main,c.cta,reply].join('\n')
    for(const [code,pattern,detail] of languageChecks) {
      const hit=full.match(pattern)
      if(hit) add(code,false,detail+' Found “'+hit[0]+'”.')
    }
    if(!out.length) add('qa_unslop_clean',true,'No mechanical AI-slop tells detected.')
    add('qa_claim_version',b.clearance==='cleared',b.clearance==='cleared'?'Gate 1 cleared for this claim.':'Review this source at Gate 1.')
    if(!c.hook.trim()||!c.meat.trim()) add('qa_copy',false,'Fill in the hook and body.')
    if(!a.platform) add('qa_container_anchor',true,'Source only. Publish the child slices.')
    else {
      const [,kind,max]=formats[a.platform]
      add('qa_platform_account',true,platform(a.platform)+' · sample account')
      const owned=kind==='mdx'||['substack','x_article'].includes(a.platform)
      if(owned && !/^## .+/m.test(main)) add('qa_aeo_structure',false,'Add an H2 heading such as “## What changed?”.')
      else if(owned&&!b.assets[0].copy.evidence&&!b.signals.length&&!/https?:\/\//.test(main)) add('qa_aeo_structure',false,'Cite a source in the article or add a reference to the source.')
      else if(owned&&!/^#{2,3} .*(\?|FAQ)/im.test(main)) add('qa_aeo_structure',false,'Add a question heading or FAQ.','warn')
      else add('qa_aeo_structure',true,owned?'H2, question heading and source present.':'Applies to owned web, blog and article assets.')
      if([...main].length>max) add('qa_platform_length',false,'Trim the main post to '+max+' characters.')
      if(isReply(c)&&[...reply].length>max) add('qa_cta_length',false,'Trim the reply to '+max+' characters.')
      if(a.platform==='youtube_short') add('qa_visibility',true,'Pending audit. Private staging only.')
    }
    const urls=(main+'\n'+reply).match(/https?:\/\/[^\s)]+/gi)||[]
    const bad=urls.find(url=>/https?:\/\/(?:www\.)?(studio\.example|subconscious\.dev)\/trial/i.test(url)&&!/[?&]utm_(?:source|content)=[^&\s]+/i.test(url))
    if(bad) add('qa_utm_params',false,'Add utm_source or utm_content to '+bad)
    else if(isReply(c)&&!reply.trim()) add('qa_utm_params',false,'Include the tracked link in the reply.','warn')
    else add('qa_utm_params',true,'CTA tracking checked.')
    if(c.placement==='in_body'&&placementFor(a.platform)!=='in_body'&&/https?:\/\//.test(main)) add('qa_cta_reach_throttle',false,'A link in the main post may reduce reach. Try the first comment or thread reply.','warn')
    const output=getOutput(c.media)
    const pass=!c.media||!!output?.passed||c.media===sample.id
    add('qa_media_audit',pass,!c.media?'No media attached.':pass?'Media cleared.':'Quarantined media. Choose a cut that passed the six checks.')
    return out.sort((x,y)=>x.code.localeCompare(y.code))
  }
  const failures = (b,a) => findings(b,a).filter(f=>f.severity==='fail')
  const blocked = b => b.assets.some(a=>failures(b,a).length)
  const dirtyBundle = b => b.assets.find(a=>s.edits[a.id])
  const status = b => b.archived?'archived':b.drained?'published':b.approval?'approved':b.sent?(blocked(b)?'qa':'banked'):b.sentBack?'qa':'drafting'
  const readyAssets = b => b.assets.filter(a=>!a.already&&a.platform)
  const guardText = {dirty:'Save edits first',blocked_gate1:'Blocked · Gate 1',blocked_qa:'Blocked · QA',blocked_status:'Blocked · Status',
    blocked_conflict:'Blocked · Conflict',eligible:'Ready to Lock',already_approved:'Locked'}
  function guard(b) {
    const pending=dirtyBundle(b)
    if(pending) return ['dirty','Save the changes to '+platform(pending.platform)+' before approval.']
    if(b.approval) return ['already_approved','One approval covers these saved versions. Editing reopens the bundle.']
    if(s.review?.id===b.id && s.review.seen!==bundleVersion(b)) return ['blocked_conflict','The bundle changed. Reload the latest diff.']
    if(b.clearance!=='cleared') return ['blocked_gate1','Clear the shared claim before approving the bundle.']
    const bad=b.assets.find(a=>failures(b,a).length)
    if(bad) return ['blocked_qa',platform(bad.platform)+' · '+failures(b,bad)[0].detail]
    if(!b.sent) return ['blocked_status','Send the bundle to review from Workshop.']
    if(s.publish.closed) return ['blocked_status','Publishing is paused in Accounts & Controls.']
    if(!readyAssets(b).length) return ['blocked_status','This source needs a publishable slice.']
    return ['eligible','Gate 1 cleared. All blocking QA checks passed. Approve this version once.']
  }
  function event(b,action,detail={}) {
    const item={action,version:bundleVersion(b),...detail}
    b.events.push({...item,id:record(action,{bundle:b.id,...item})})
  }
  function reopen(b) {
    if(b.approval) {
      event(b,'Approval revoked',{jobs:b.jobs.map(j=>j.id)})
      b.approval=null
      b.jobs=[]
    }
  }
  function saveDraft(b,a,copy) {
    if(a.already||b.drained||b.archived) return false
    if(copy.when && copy.when.slice(0,10)<today) return problem('Choose a future posting time.')
    if(JSON.stringify(copy)!==JSON.stringify(a.copy)) {
      reopen(b)
      a.saved=snapshot(copy)
      a.versions.push(a.saved)
      a.copy=a.saved.copy
      if(b.id===a.id) changeClaim(b)
      b.version++
      event(b,'Saved · qa_gate',{asset:a.id,checks:findings(b,a).map(f=>[f.code,f.severity])})
    }
    delete s.edits[a.id]
    if(s.review?.id===b.id) {
      s.review.seen=bundleVersion(b)
      s.review.saved=a.id
    }
    return true
  }
  function approve(b) {
    if(guard(b)[0]!=='eligible') return
    b.approval={version:bundleVersion(b),id:record('gate2_approve',{bundle:b.id,saved:b.assets.map(a=>a.saved.id)})}
    b.jobs=readyAssets(b).map(a=>({
      id:++s.job,asset:a.id,platform:a.platform,key:a.key,version:a.saved,when:a.copy.when||today+'T12:08',
      state:'approved',type:formats[a.platform][1],text:post(a),reply:isReply(a.copy)?a.copy.comment:'',link:tracked(a.platform,a.key)
    }))
    event(b,'Approved',{jobs:b.jobs.map(j=>j.id)})
  }
  function renderPayload(j) {
    const main=j.text,cta=j.reply
    const fields={main,canonical:'https://studio.example/'+j.key,utm:j.link}
    if(cta) fields.cta=cta
    if(j.type==='api') {
      const li=j.platform.startsWith('linkedin_')
      const req=li?{commentary:main}:{text:main}
      if(j.platform.startsWith('youtube_')) req.privacyStatus='private'
      const items=[req]
      if(cta) items.push(li?{object:'<parent>',message:{text:cta}}:{reply:{in_reply_to_tweet_id:'<parent>'},text:cta})
      fields.api=JSON.stringify(items,null,2)
    } else if(j.type==='mdx') {
      const lines=main.split('\n')
      fields.mdx='--- /dev/null\n+++ b/'+j.key+'.mdx\n@@ -0,0 +1,'+lines.length+' @@\n+'+lines.join('\n+')
    } else fields.manual=JSON.stringify({job_id:j.id,platform_slug:j.platform,body:main,cta_placement:j.version.copy.placement,first_comment:cta},null,2)
    return fields
  }
  function drain(b) {
    if(!b?.approval||b.approval.version!==bundleVersion(b)||b.drained||s.publish.closed||dirtyBundle(b)) return problem('Check the saved versions and the publish gate first.')
    const pending=b.jobs.filter(j=>j.state==='approved')
    if(!pending.length) return
    const through=pending.map(j=>j.when).sort().at(-1)
    for(const j of pending) {
      const claim=record('claimed',{job:j.id,version:j.version.id})
      const parent=j.reply&&j.type==='api'?record('parent_publish',{job:j.id,text:j.text}):null
      const settlement=record('mock_sink',{job:j.id,parent,request:renderPayload(j),outbound_network_calls:0})
      const counts={impressions:1000,views_3s:420,thruplays_or_hold:210,clicks:45,likes:38,comments:7,shares:12}
      const telemetry=record('mock_sink_telemetry',{job:j.id,counts,is_test:true})
      j.state='published_api'
      j.receipt={claim,parent,settlement,telemetry,counts}
    }
    b.drained={through,jobs:pending.length,two:pending.filter(j=>j.receipt.parent).length}
    event(b,'Mock sink',b.drained)
    draw('[data-smoke-drained]')
  }
  function purge(b) {
    if(!b?.drained) return
    b.archived=true
    b.approval=null
    for(const a of b.assets) delete s.edits[a.id]
    for(const j of b.jobs) j.state='cancelled'
    event(b,'Logical purge',{assets:b.assets.map(a=>a.id),append_only_rows_deleted:0})
    s.smoke=null
    s.purged=b.id
    s.publish.view='approvals'
    if(s.ws.bundle===b.id) Object.assign(s.ws,{bundle:0,asset:0,path:'slice',origin:'recording'})
    draw('[data-smoke-purged]')
  }
  function payload(j,short=false) {
    const fields=renderPayload(j)
    const field=(name,label)=>fields[name]?`<strong>${label}</strong><pre data-payload-field="${name}">${esc(fields[name])}</pre>`:''
    const summary=short?'Publish Gate · Inspect payload':list([j.platform.replaceAll('_',' '),'Job #'+j.id,j.state==='published_api'?'Simulated':j.state])
    return `<details class="smoke-preview" data-publish-payload="${j.id}" data-platform="${j.platform}"><summary>${summary}</summary>
      <div class="smoke-payload" data-payload-kind="${j.type}" data-cta-placement="${j.version.copy.placement}">
      <span>${platform(j.platform)} · CTA ${placements[j.version.copy.placement]} · ${digest(j.version,12)}</span>
      ${field('api','API request bodies')}${field('mdx','MDX diff · new file')}${j.type==='manual'?'<strong>Manual copy packet</strong>':''}
      ${field('main','Main post')}${field('cta',j.version.copy.placement==='thread_reply'?'Thread reply / CTA':'First comment / CTA')}
      ${field('canonical','Canonical URL')}${field('utm','UTM URL')}${field('manual','Full copy packet')}
      ${j.receipt?`<strong>Mock sink · Audit history</strong><pre>${json(j.receipt)}</pre>`:''}</div></details>`
  }
  const smokeBtn=(act,text,extra='',style='')=>button('smoke-'+act,text,' data-action="smoke-'+act+'"'+extra,style)
  function smokeBanner() {
    const b=activeBundle(),gate=s.tab==='publishing'
    const index=Object.keys(tabs).indexOf(s.tab)
    const next=Object.keys(tabs)[index+1]
    const detail=gate&&b?.approval?b.drained?'All jobs were simulated. Purge the bundle when you finish.':'Inspect the payloads before the dry run.':tabs[s.tab][2]
    const last=s.bundles.find(x=>x.id===s.purged)
    return `<section class="smoke-banner" aria-label="Smoke-test walkthrough" data-panel="mkt-smoke" data-test-mode="${b?1:0}"${props({'data-smoke-bundle-id':b?.id})}>
      <div class="ops-toolbar"><div><strong>${b?'Test mode · Live publishing disabled':'Smoke test · Isolated from live publishing'}</strong>
      ${b?`<p>Bundle #${b.id} · ${detail}</p>`:''}</div>
      <div class="ops-actions">${!b?smokeBtn('create','Run Smoke-Test Walkthrough'):next?smokeBtn('next','Next · '+esc(tabs[next][0]),'','primary'):''}
      ${!b&&s.tab==='workshop'&&currentBundle()?smokeBtn('inspect','Inspect test bundle #'+currentBundle().id,'','primary'):''}
      ${b?smokeBtn('exit','Exit test mode'):''}</div></div>
      ${gate&&b?`${b.jobs.length?`<div class="smoke-gate" data-panel="smoke-publish-gate">
        <strong>Publish Gate · ${b.jobs.length} test jobs</strong>${b.jobs.map(j=>payload(j)).join('')}</div>`:''}
        <div class="ops-actions">
          ${b.approval?smokeBtn('drain','Mock-Sink Dry-Run Drain',disabled(b.drained||s.publish.closed||dirtyBundle(b)),'primary'):smokeBtn('review','Review at Gate 2','','primary')}
          ${smokeBtn('purge','Logical Purge Smoke-Test Bundle',disabled(!b.drained))}
          ${b.approval&&!b.drained?empty(s.publish.closed?'Resume the gate in Accounts & Controls.':dirtyBundle(b)?'Save your Workshop edits first.':'Dry run advances the test clock to the last due job.'):''}
        </div>
        ${b.drained?`<div tabindex="-1" role="status" data-smoke-drained="${b.id}" data-outbound-network-calls="0">
          Mock sink · ${b.drained.jobs} jobs settled · ${b.drained.two} two-phase CTAs · <code>outbound_network_calls: 0</code>
          <p>Test clock · ${esc(b.drained.through.replace('T',' '))} PT · Sample reports exclude these jobs.</p></div>`:''}`:''}
      ${last&&!b&&gate?`<div tabindex="-1" role="status" data-smoke-purged="${last.id}">Purged test bundle #${last.id} · ${last.assets.length} assets archived · Audit history retained.
        <details><summary>Audit history</summary><pre>${json(last.events)}</pre>${last.jobs.map(j=>payload(j)).join('')}</details></div>`:''}
    </section>`
  }
  function header() {
    return `<header class="ops-header" data-panel="mkt-header"><div class="ops-header-top">
      <div><p class="cc-label">Command Center · Marketing Studio</p><h2>Marketing</h2></div>
      <nav class="ops-subnav" aria-label="Marketing Studio sections" data-panel="mkt-subnav">${Object.entries(tabs).map(([key,[title]])=>
        button('tab',esc(title)+(key==='publishing'?` <span class="mkt-approval-count" data-gate2-count="${queue().length}" aria-label="${queue().length} Gate 2 approvals pending">${queue().length}</span>`:''),
          props({'data-mkt-tab':key})+pressed(key===s.tab),'ops-subtab')).join('')}</nav></div>
      <p class="ops-muted">${esc(tabs[s.tab][1])}</p></header>`
  }

  function metadata(c,immutable=false) {
    return `<div class="mk-stack">
      ${pair(label('Pillar',select('pillar',pillars,c.pillar,'Pillar',disabled(immutable))),
        label('Mode',select('mode',{nurture:'Nurture',launch:'Launch'},c.mode,'Mode',disabled(immutable))))}
      ${label('Publish on · America/Los_Angeles',input('schedule',c.when,' type="datetime-local" min="'+today+'T00:00"'+disabled(immutable)))}
      <small data-when-help>${c.when?'Publishing still requires Gate 2 approval.':'Banked without a posting date.'}</small>
      ${button('workshop-bank','Clear date',disabled(immutable||!c.when))}
    </div>`
  }
  function patternPicker() {
    const ws=s.ws
    const options=Object.fromEntries(s.patterns.filter(p=>!p.retired&&!ws.pins.includes(p.key)).map(p=>[p.key,list([p.key,roles[p.role],p.title])]))
    return `<div class="ws-fields">${label('Shelf 1 · Patterns, formats &amp; skills',select('pattern',{'':'Add a stored pattern or skill…',...options},ws.picker,'Add a stored pattern or skill',' data-act="workshop-pattern"'))}
      ${button('workshop-add-pattern','Add to selection',disabled(!ws.picker))}
      ${ws.pins.length?`<div class="ws-wrap">${ws.pins.map(key=>button('remove-pattern',esc(key)+' ×',props({'data-pattern-key':key,title:'Remove '+key}))).join('')}</div>`:''}
    </div>`
  }
  function sourceForm() {
    const w=s.ws, origin=w.origin, d=w.sources[origin], b=currentBundle()
    const shown=origin==='existing'&&b?b.assets[0].copy.meat:d.text
    const upload=origin==='upload'
    const isRecording=origin==='recording'
    const isSaved=origin==='existing'
    const canEdit=!isSaved&&!isRecording
    const filename=d.recording?getSource(d.recording)?.name:''
    const count=w.targets.length*w.variants
    return `<div class="ws-start"><section class="ws-fields ops-card" data-panel="workshop-source">
      <h3>Start with a source</h3><div class="ws-wrap">${toggleButtons('origin',origins,origin)}</div>
      ${origin==='url'?`${label('Published article',input('url',d.url,' type="url" placeholder="https://…"'))}
        <small>Paste the article text below. The demo keeps the URL as a reference and never fetches it.</small>`:''}
      ${upload?`<label>Markdown, transcript, audio or video<input type="file" data-act="workshop-upload" accept=".txt,.md,.mdx,.srt,.vtt,video/*,audio/*"></label>
        <small>Files stay in this tab. Add the transcript for your own recordings.</small>${button('sample-upload','Use sample recording')}${filename?empty(esc(filename)):''}`:''}
      ${isRecording?`${label('Media Studio recording',select('recording',idOptions(s.media.sources,r=>r.name+(r.text?' · Ready':' · Raw')),d.recording,'Media Studio recording',' data-act="workshop-recording"'))}
        ${d.recording===sample.id?`<video controls playsinline preload="metadata" class="ws-video" aria-label="Customer interviews sample with captions" src="${sample.url}"></video>`:''}`:''}
      ${isSaved||origin==='brief'?label(isSaved?'Source':'Research brief',select('source',{'':isSaved?'Choose a saved source…':'Write a brief below…',...sourceKeys()},isSaved?b?.id:'','Source')):''}
      ${isSaved&&b?`<small>${esc(b.assets[0].copy.hook)} · ${esc(pillars[b.assets[0].copy.pillar])} · ${b.assets[0].already?'Already published':'Unpublished'}</small>`:''}
      ${!canEdit||upload&&filename?`<p class="ws-excerpt">${esc(shown||'')}</p>`:''}
      ${!isSaved?`${label('Source title',input('source-title',d.title,' maxlength="160"'))}
        ${canEdit||d.recording!==sample.id?label(d.recording?'Transcript':'Source text',area('brief',d.text,5,' maxlength="45000"')):''}
        ${check('already_published',d.published,'Already published · skip the source at publishing')}
        ${pair(label('Pillar',select('pillar',pillars,w.pillar,'Pillar')),label('Mode',select('mode',{nurture:'Nurture',launch:'Launch'},w.mode,'Mode')))}`:''}
    </section>
    <section class="ops-card ws-fields" data-panel="workshop-recipe">
      <h3>Plan your series</h3>
      ${pair(label('Slicing recipe',select('recipe',recipes,w.recipe,'Slicing recipe')),label('Drafts per platform',select('variants',{1:1,2:2,3:3,4:4,5:5},w.variants,'Drafts per platform')))}
      <div><h4>Target platforms</h4><div class="ws-wrap">${Object.entries(channels).map(([k,name])=>button('platform',esc(name),props({'data-platform':k})+pressed(w.targets.includes(k)))).join('')}</div></div>
      ${patternPicker()}
      ${label('Editorial brief',area('editorial_brief',w.editorial,3,' maxlength="1000"'))}
      <small>Optional. Describe your audience, strategy and relevant insights for this run. The demo uses local templates.</small>
      ${check('generate_patterns',w.generate,'Generate fresh hooks and formats')}
      ${primary('workshop-slice','Draft '+count+' post'+(count===1?'':'s'),disabled(!count||s.publish.paused))}
      ${s.publish.paused?empty('Resume automation in Publishing to draft posts.'):''}
    </section></div>`
  }
  function showDraft(b,a,inspect=false) {
    Object.assign(s.ws,{path:'edit',bundle:b.id,asset:(a||b.assets[1]||b.assets[0]).id,inspect})
    s.tab='workshop'
    s.drawer=null
    s.review=null
  }
  function slice() {
    const w=s.ws
    if(!w.targets.length||s.publish.paused) return
    const previous=w.origin==='existing'?currentBundle():null
    const old=previous?.assets[0]
    const d=w.sources[w.origin]
    const title=(old?.copy.hook||d.title||'').trim(),text=(old?.copy.meat||d.text||'').trim()
    if(w.origin==='url') {
      try { if(!['http:','https:'].includes(new URL(d.url).protocol)) throw new Error() }
      catch {return problem('Enter a valid article URL.')}
    }
    if(!text||!title) return problem('Add the source title and text or choose the sample recording.')
    if(d.recording!==sample.id&&d.recording) getSource(d.recording).text=text
    const b=makeBundle({title,text,origin:previous?.origin||w.origin,source:old?.copy.evidence||d.url||(d.recording?'recording:'+d.recording:''),
      recording:previous?.recording||d.recording,already:old?.already??d.published,pillar:old?.copy.pillar||w.pillar,mode:old?.copy.mode||w.mode,
      targets:Object.keys(formats).filter(k=>w.targets.includes(k)),variants:+w.variants,pins:w.pins,generate:w.generate,editorial:w.editorial,
      topic:previous?s.topics.find(t=>t.id===previous.topic):null})
    showDraft(b)
    draw('[data-panel=workshop-editor]')
    notice((b.assets.length-1)+' drafts saved · Local templates')
  }
  function writing() {
    const w=s.ws,d=w.write
    return `<div class="ws-start ws-write" data-panel="workshop-mdx"><section class="ops-card ws-fields">
      ${label('Title',input('title',d.hook,' placeholder="Give your story a title" maxlength="160"'))}
      ${label('Markdown / MDX',area('mdx',d.meat,14,' placeholder="## What we learned" maxlength="45000"'))}
      <div class="ops-actions">${button('save-mdx','Save source')}${button('review-mdx','Send solo to review')}${primary('slice-mdx','Save &amp; slice')}</div>
    </section><aside class="ops-card ws-fields"><h3>Metadata</h3>
      ${label('Slug',input('slug',w.slug,' placeholder="'+esc(slug(d.hook))+'"'))}${label('Summary',area('summary',d.summary,3))}
      ${metadata(d)}<h3>Evidence</h3>${label('Sources and references',area('evidence',d.evidence,3))}
    </aside></div>`
  }
  function quickDraft() {
    const platform=s.ws.quickPlatform
    return {id:0,key:'quick-'+platform,platform,copy:s.ws.quick}
  }
  function startOne(action) {
    const w=s.ws,quick=w.path==='quick',c=quick?w.quick:w.write
    if(!c.hook.trim()||!c.meat.trim()) return problem('Add a title or hook and a body first.')
    if(c.when&&c.when.slice(0,10)<today) return problem('Choose a future posting time.')
    const anch=quick?w.quickPlatform:'blog_mdx'
    const b=makeBundle({title:c.hook,text:c.meat,origin:'manual',source:c.evidence,anchorPlatform:anch,anchorKey:quick?'quick':w.slug,anchorCopy:c,pins:quick?w.pins:[]})
    if(quick) w.quick=initialCopy({placement:placementFor(w.quickPlatform)})
    else {w.write=initialCopy(); w.slug=''}
    showDraft(b,b.assets[0])
    if(action==='slice-mdx') {w.path='slice';w.origin='existing'}
    if(action==='review-mdx'||action==='workshop-send') return submitReview(b,b.assets[0])
    draw('[data-panel=mkt-workshop]')
    notice('Source saved')
  }
  function workshopTree(b,a) {
    const root=b.assets[0],children=b.assets.slice(1)
    return `<aside class="ws-tree" data-panel="workshop-tree"><div class="ws-source">
      <small>Source · ${children.length} drafts</small>
      ${button('workshop-anchor',esc(root.copy.hook),pressed(root===a)+props({title:root.copy.hook}))}
      ${button('slice-again','Slice this source')}
      </div><div class="ws-list">${[...new Set(children.map(d=>d.platform))].map(p=>{
        const drafts=children.filter(d=>d.platform===p)
        return `<div data-group="${p}"><h4>${platform(p)} · ${drafts.length}</h4>
        ${drafts.map(d=>button('draft',`<span>${s.edits[d.id]?'• ':''}${esc(d.copy.hook)}</span><small>${d.copy.when.slice(5,10)||statuses[status(b)]}</small>`,
          props({'data-slice':d.id,title:d.copy.hook})+pressed(d===a))).join('')}</div>`
      }).join('')}</div></aside>`
  }
  function copyFields(a,c,review=false,quick=false,long=false) {
    const field=(caption,body)=>label(review?`<span class="cc-label">${caption}</span>`:caption,body)
    const options=[...new Set(['in_body',placementFor(a.platform),a.copy.placement])]
    return `${field(long?'Title':'Hook',area('hook',c.hook,2,' data-hook maxlength="1500"'))}
      ${field(long?'Markdown / MDX':quick||review?'Body':'Meat',area(review?'body':'meat',c.meat,long?10:5,' maxlength="45000"'))}
      ${long?`${field('Summary',area('summary',c.summary))}${field('Sources',area('evidence',c.evidence,3))}`:
      `${field('CTA'+(c.placement==='in_body'&&c.cta?' · tracked link included':''),area('cta',c.cta))}
      <label class="${review?'':'ws-placement'}"><span class="${review?'cc-label':''}">${review?'CTA placement':'Link placement'}</span>
        ${select('cta_placement',Object.fromEntries(options.map(k=>[k,placements[k]])),c.placement,review?'CTA placement':'Link placement',disabled(options.length===1))}
      </label>
      ${field('First comment / reply',area(review?'first_comment':'cta_comment_text',c.comment,2,
        disabled(!isReply(c))+' placeholder="'+(isReply(c)?'Include the tracked link.':'Choose a first comment or reply above.')+'"'))}`}`
  }
  function preview(a,c) {
    const text=post(a,c),max=formats[a.platform]?.[2]
    const count=[...text].length
    return `<article class="ws-fields" data-panel="workshop-preview">
      <div class="ws-row"><h3>Live preview</h3><small class="${count>max?'ws-alert':''}">${count}${max?' / '+max:''} chars</small></div>
      <div class="ws-author"><strong>Marketing Studio · Sample account</strong><small>${esc(platform(a.platform))}</small></div>
      <div class="ws-copy">${esc(text||'Your post will appear here.')}</div>
      ${isReply(c)?`<div class="ws-reply"><strong>${placements[c.placement]}</strong><div class="ws-copy">${esc(c.comment||'Add the follow-up below your post.')}</div></div>`:''}
      ${c.media?empty('Attached · '+esc(getOutput(c.media)?.title||sample.name)):''}
    </article>`
  }
  function inspector(b,a,c,immutable) {
    const root=b?.assets[0],dirty=!!s.edits[a.id]
    const outputs=s.media.assets.filter(x=>!x.retired)
    return `<section data-panel="workshop-inspector" class="ws-fields"><h3>Inspector</h3>${metadata(c,immutable)}
      ${!b?patternPicker():`<small>${a===root?'Source':'Original draft · Model · fixture-content-llm-v1'} · Sample data</small>
        <h4>Source &amp; evidence</h4><blockquote>${esc(head(root.copy.meat,450))}</blockquote>
        <small>${esc(root.copy.hook)} ${b.recording?button('jump-media','00:00',props({'data-recording':b.recording})):''}</small>
        <details><summary>Claim &amp; references</summary>
          <p class="ws-copy">${esc(root.copy.summary||root.copy.hook)}</p><small>${esc(root.copy.evidence)}</small>
          ${b.signals.map(id=>`<p>${esc(signalById(id)?.title||'')}</p>`).join('')}
          ${b.editorial?`<p>Editorial brief · ${esc(b.editorial)}</p>`:''}
          <p>${stages.join(' → ')}</p>
        </details><h4>Pinned patterns &amp; skills</h4>${pinList(a.pins)}
        ${button('open-vault','View test patterns in Vault')}
        <h4>QA · ${dirty?'last saved version':'current version'}</h4>${findings(b,a).map(f=>`<small class="${f.severity==='pass'?'':'ws-alert'}">${f.severity==='pass'?'✓ ':''}${esc(f.detail)}</small>`).join('')}
        <h4>Media</h4>${c.media?`<div>${esc(getOutput(c.media)?.title||sample.name)} ${button('detach-media','Detach',disabled(immutable||dirty))}</div>`:''}
        ${select('media',{'':dirty?'Save before attaching media':'Choose from Media Studio…',[sample.id]:sample.name,...idOptions(outputs,o=>o.title)},'','Media to attach',' data-act="workshop-attach"'+disabled(immutable||dirty))}
        ${button('workshop-attach-confirm','Attach media',' disabled')}${button('open-media','Open Media Studio')}`}
    </section>`
  }
  function editorStatus(b,a) {
    if(a.already||b?.drained) return 'Read only'
    if(s.edits[a.id]) return 'Unsaved'
    if(!b) return 'QA pending'
    const n=failures(b,a).length
    return n?n+' QA issue'+(n===1?'':'s'):'QA passed'
  }
  function editor(b) {
    const w=s.ws, quick=!b, a=quick?quickDraft():selectedDraft(b), c=edited(a),idx=b?.assets.indexOf(a)
    const immutable=!!(a.already||b?.drained)
    const long=!quick&&a===b.assets[0]&&a.platform==='blog_mdx'
    return `<div class="ws-frame ${quick?'ws-quick':''}">${quick?'':workshopTree(b,a)}
      <section class="ws-detail" tabindex="-1" data-panel="workshop-editor">
        <header class="ws-toolbar"><strong>${quick?'Quick post':platform(a.platform)}</strong>
          ${quick?'':button('workshop-review','Open review')+(b.assets.length>1?button('prev-draft','←',' aria-label="Previous draft"'+disabled(idx<=1))+button('next-draft','→',' aria-label="Next draft"'+disabled(idx===b.assets.length-1)):'')}
          ${button('workshop-preview','Preview','','ws-short')}
          ${button('workshop-inspect','Inspector',props({'aria-expanded':w.inspect}))}
        </header>
        <div class="ws-canvas"><fieldset class="ws-fields ws-editor-fields"${disabled(immutable)}>
          ${quick?pair(label('Platform',select('platform_slug',channels,w.quickPlatform,'Platform')),label('Account',select('account_slug',{sample:'Sample · '+platform(a.platform)},'sample','Account',' disabled'))):''}
          ${copyFields(a,c,false,quick,long)}
        </fieldset><aside class="ws-right">${w.inspect?inspector(b,a,c,immutable):preview(a,c)}</aside></div>
        <footer data-panel="workshop-actions">
          <small data-draft-status>${editorStatus(b,a)}</small>
          ${button('workshop-send','Send to review',disabled(immutable))}
          ${button('workshop-save','Save',disabled(immutable))}
          ${primary('workshop-schedule',c.when?'Reschedule':'Schedule',disabled(immutable))}
        </footer>
      </section></div>`
  }
  function workshop() {
    const w=s.ws,b=w.path==='edit'?starter():currentBundle()
    return `<div class="ws" data-panel="mkt-workshop" data-workshop-view="${w.path}" tabindex="-1">
      <div class="ws-alert">${s.publish.closed?'Publishing is paused. You can keep drafting.':'Test workspace · Live publishing disabled'}</div>
      <nav class="ws-paths" data-panel="workshop-paths" aria-label="Start a draft">
        ${Object.entries(starts).map(([k,name])=>button('path',`<span class="ws-wide">${name}</span><span class="ws-short">${{slice:'Slice',write:'Write',quick:'Quick post'}[k]}</span>`,props({'data-path':k,'aria-label':name})+pressed(w.path===k))).join('')}
        ${select('saved-source',{'':'Open saved drafts…',...sourceKeys()},w.path==='edit'?b?.id:'','Open a saved source',' data-act="workshop-open"')}
      </nav>
      ${w.path==='slice'?sourceForm():w.path==='write'?writing():editor(w.path==='quick'?null:b)}
    </div>`
  }
  function submitReview(b,a) {
    const pending=dirtyBundle(b)
    if(pending) return problem('Save the unsaved '+platform(pending.platform)+' draft before sending this series to review.')
    b.sent=true
    b.sentBack=false
    event(b,'Sent to review',{status:status(b)})
    if(!s.smoke) s.smoke=b.id
    reviewBundle(b,a)
  }
  function saveWorkshop(act) {
    if(s.ws.path==='quick'||s.ws.path==='write') return startOne(act)
    const b=currentBundle(),a=selectedDraft(b)
    const changed=edited(a).when!==a.copy.when
    if(!saveDraft(b,a,edited(a))) return
    if(act==='workshop-send') return submitReview(b,a)
    draw('[data-act=workshop-save]')
    notice(changed?'Schedule saved':'Saved · '+editorStatus(b,a))
  }

  function reviewBundle(b,a) {
    const asset=a||b.assets[0]
    s.review={id:b.id,asset:asset.id,seen:bundleVersion(b),diff:'diff',saved:0,notes:''}
    s.drawer='review'
    draw('[data-act=close-mkt-drawer]')
  }
  function diffView(b,a) {
    const v=a.versions,baseline=v.at(-2)?.copy||b.assets[0].copy
    const lines=c=>(post(a,c)+(isReply(c)?'\n'+c.comment:'')).split('\n')
    const before=lines(baseline), after=lines(edited(a))
    let rows='',added=0,removed=0,same=0
    const line=(x,y,op,value,kind)=>`<div class="mkt-diff-${kind}"><span>${x}</span><span>${y}</span><b>${op}</b><span>${esc(value)}</span></div>`
    for(let i=0;i<Math.max(before.length,after.length);i++) {
      if(before[i]===after[i]) {rows+=line(i+1,i+1,' ',before[i],'same');same++}
      else {
        if(i<before.length) {rows+=line(i+1,'','-',before[i],'remove');removed++}
        if(i<after.length) {rows+=line('',i+1,'+',after[i],'add');added++}
      }
    }
    return `<section data-panel="mkt-inline-diff" class="ops-card mk-stack"><div class="ops-toolbar"><div>
      <h4 class="cc-label">Draft Diff · ${esc(a.key)}</h4><small>+${added} / -${removed} lines (${same} unchanged)</small></div>
      <div class="ops-seg">${toggleButtons('diff',{diff:'Unified Diff',text:'Current Text'},s.review.diff)}</div></div>
      ${s.review.diff==='diff'?`<div class="mkt-diff-view" role="region" aria-label="Unified draft diff">${rows}</div>`:`<pre>${esc(after.join('\n'))}</pre>`}
    </section>`
  }
  function qaCard(b,a) {
    const rows=findings(b,a),ok=!rows.some(f=>f.severity==='fail')
    return `<section class="ops-card mk-stack" data-panel="mkt-qa-findings" tabindex="-1">
      <div class="ops-toolbar"><h4 class="cc-label">Deterministic QA Gate Findings (${rows.length})</h4>
      ${pill(ok?'All Checks Clear':'Blocking Failures',ok?'green':'red')}</div>
      <ul class="mkt-qa-list">${rows.map(f=>`<li data-check-code="${f.code}" data-severity="${f.severity}">${pill(f.code,f.severity==='pass'?'green':'red')} <strong>${f.severity}</strong> ${esc(f.detail)}</li>`).join('')}</ul>
      ${!a.already&&!b.drained?empty('Try adding “seamless” to the body. Save to see which rule blocks it.'):''}
    </section>`
  }
  function gateCard(b) {
    const [kind,reason]=guard(b),ready=kind==='eligible'
    return `<section class="ops-card mk-stack" data-panel="mkt-gate2-card">
      <div class="ops-toolbar"><h4 class="cc-label">Gate 2 · Mike Publish Lock</h4>${pill(guardText[kind],ready||kind==='already_approved'?'green':'red',' data-gate2-guard="'+kind+'"')}</div>
      <p class="ops-muted" data-gate2-reason>${esc(reason)}</p>
      <div class="ops-actions">${pill('seen '+b.assets[0].saved.hash.slice(0,12))} ${pill('Review #'+b.id+' v'+b.version)}</div>
      <div class="ops-actions">${accent('gate2-approve','Approve (Mike)',disabled(!ready))}
        ${button('gate2-send-back','Send Back to QA',disabled(b.drained||dirtyBundle(b)||!b.sent))}</div>
      ${!b.sent?button('to-workshop','Open in Workshop'):''}
      ${b.approval?`<p role="status">${b.jobs.length} eligible jobs · ${b.approval.id?'One approval':''}</p>${primary('publish-gate','Open Publish Gate')}`:''}
    </section>`
  }
  function reviewPanel() {
    const r=s.review,b=bundleById(r.id),a=b.assets.find(d=>d.id===r.asset),root=b.assets[0]
    const canEdit=!a.already&&!b.drained,dirty=!!s.edits[a.id],saved=r.saved===a.id&&!dirty
    const c=edited(a)
    const note=dirty?'Unsaved changes':saved?'Saved · QA '+(failures(b,a).length?'blocked':'passed'):'Saved version'
    const clear=b.clearance==='cleared'
    const recording=getSource(b.recording)
    return `<div class="mk-stack" data-panel="mkt-review-drawer">
      <div class="ops-actions"><span class="cc-label">Gate 1 &amp; Gate 2</span>${pill(status(b),status(b)==='qa'?'red':'green')}<code>${b.assets.length} pieces</code>hash ${digest(root.saved,12)}
        ${button('jump-qa','QA findings')}${button('jump-gate',clear?'Gate 2':'Gate 1')}</div>
      ${r.confirm?`<div role="alertdialog" class="mk-confirm" data-nested-modal="true"><strong>${r.confirm==='gate1-reject'?'Reject this claim?':'Send this bundle back to QA?'}</strong>
        ${accent('confirm-nested-action','Confirm')}${button('cancel-nested-action','Cancel')}</div>`:''}
      <div class="mkt-review-grid"><aside class="mk-stack">
        <section class="ops-card mk-stack" data-panel="mkt-reslice-tree"><div class="ops-toolbar">
          <h4 class="cc-label">Review Bundle</h4><small>${b.assets.length-1} slices</small></div>
          <div class="mkt-tree">${b.assets.map(d=>{
            const n=failures(b,d).length
            return button('review-node',`<span class="mk-tree-top"><code>${d===root?'Anchor · ':'↳ '}${esc(d.key)}</code>${pill(status(b))}</span>
              <span class="ops-actions">${pill(d.platform||'source')}${pill(n?n+' QA Fail':'QA passed',n?'red':'green')}</span>`,
              props({'data-reslice-node':d.key,'data-asset-id':d.id,title:d.copy.hook})+pressed(d===a))
          }).join('')}</div>
        </section>
        <section class="ops-card mk-stack" data-panel="mkt-gate1-card" tabindex="-1">
          <div class="ops-toolbar"><h4 class="cc-label">Gate 1 · Claim Clearance</h4>
            ${pill(clear?'Cleared':b.clearance==='rejected'?'Rejected':'Required',clear?'green':'red',' data-gate1-status="'+b.clearance+'"')}</div>
          ${kv([['Core Claim',esc(root.copy.summary||root.copy.hook)],['Claim Locator',esc(root.copy.evidence||'—')],['Opening Line',esc(root.copy.hook)],
            ['Body Proof',esc(head(root.copy.meat,300))],['Claim Version Hash',digest(b.claim,16)]])}
          <p class="ops-muted">${clear?'Gate 1 claim cleared · '+(b.reviewer?'Mike':'auto_first_party'):'Compare the claim to the source before clearing it.'}</p>
          ${label('Reviewer Notes (optional)',input('notes',r.notes,' placeholder="Verified against benchmark commit / citation"'+disabled(b.drained)))}
          <div class="ops-actions">${accent('gate1-clear','Clear Claim (Gate 1)',disabled(b.drained||dirtyBundle(b)))}${button('gate1-reject','Reject Claim',disabled(b.drained||dirtyBundle(b)))}</div>
        </section>
        ${gateCard(b)}
        <details class="ops-card"><summary>Review history</summary><pre>${json(b.events)}</pre></details>
      </aside>
      <div class="mk-stack">
        <section class="ops-card mk-stack" data-panel="mkt-quick-edit" tabindex="-1" data-asset-id="${a.id}">
          <div class="ops-toolbar"><h4 class="cc-label">${canEdit?'Quick edit':'Reviewed copy'} · ${a.platform||'Source'}</h4><small>Sample account</small></div>
          <small>${a.already?'Already published · excluded from publishing':!a.platform?'Source only':a.copy.when?esc(a.copy.when)+' PT':'Banked · no publish date'}</small>
          <fieldset class="mk-stack"${disabled(!canEdit)}>${copyFields(a,c,true)}</fieldset>
          ${canEdit?`<div class="ops-actions">${accent('gate2-save','Save &amp; run QA',disabled(!dirty||!c.hook.trim()||!c.meat.trim()))}${button('gate2-discard','Discard edits',disabled(!dirty))}</div>`:''}
          <div role="status" data-review-status${saved?props({'data-gate2-receipt':a.saved.hash}):''}>
          <strong>${note}</strong>${digest(a.saved,64,props({'data-approval-hash':a.saved.hash}))}</div>
          ${a.platform?`<small>Tracked link · ${esc(tracked(a.platform,a.key))}</small>`:''}
          ${a.pins.length?`<details><summary>Component attribution (${a.pins.length})</summary>${pinList(a.pins)}</details>`:''}
        </section>
        ${diffView(b,a)}
        ${qaCard(b,a)}
        ${recording?`<section class="ops-card mk-stack" data-panel="mkt-media-scrubber">
          <h4 class="cc-label">Media · ${esc(recording.name)}</h4>
          <video controls playsinline preload="metadata" src="${esc(recording.url)}" aria-label="Review source with captions"></video>
          <p>${esc(recording.text)}</p>${button('jump-media','Open Media Studio',props({'data-recording':recording.id}))}
        </section>`:''}
      </div></div>
    </div>`
  }
  function openPublish(b,view='approvals') {
    s.drawer=null
    s.review=null
    s.tab='publishing'
    s.smoke=b?.id||null
    s.publish.view=view
    s.publish.channel=''
    s.publish.wave=''
    draw('[data-panel=mkt-smoke]')
  }
  function reviewAction(act,el) {
    const r=s.review,b=bundleById(r.id),a=b.assets.find(d=>d.id===r.asset)
    if(act==='review-node') {r.asset=+el.dataset.assetId; r.diff='diff';draw('[data-panel=mkt-quick-edit]');return}
    if(act==='diff') {r.diff=el.dataset.diff;draw();return}
    if(act==='jump-qa') return focus('[data-panel=mkt-qa-findings]')
    if(act==='jump-gate') return focus(b.clearance==='cleared'?'[data-act=gate2-approve]:enabled, [data-panel=mkt-gate2-card]':'[data-panel=mkt-gate1-card]')
    if(act==='publish-gate') return openPublish(b,'schedule')
    if(act==='to-workshop') {showDraft(b,a);draw('[data-panel=workshop-editor]');return}
    if(act==='gate2-save') {
      if(!saveDraft(b,a,edited(a))) return
      draw()
      if(failures(b,a).length) notice(failures(b,a)[0].detail,true)
      return
    }
    if(act==='gate2-discard') {delete s.edits[a.id];r.saved=0;draw('[data-panel=mkt-quick-edit]');return}
    if(act==='gate2-approve') {approve(b);draw('[data-act=publish-gate]');return}
    if(act==='gate1-clear') {
      if(!b.sent || b.clearance!=='cleared') reopen(b)
      b.clearance='cleared';b.reviewer=true;b.sent=true;b.sentBack=false
      event(b,'Gate 1 · Cleared',{notes:r.notes});draw('[data-panel=mkt-gate2-card]');return
    }
    if(act==='gate1-reject'||act==='gate2-send-back') {r.confirm=act;draw('[data-act=cancel-nested-action]');return}
    if(act==='cancel-nested-action') {r.confirm=null;draw();return}
    if(act==='confirm-nested-action') {
      reopen(b)
      if(r.confirm==='gate1-reject') {b.clearance='rejected';event(b,'Gate 1 · Rejected',{notes:r.notes})}
      else {b.sent=false;b.sentBack=true;event(b,'Sent back to QA')}
      r.confirm=null
      draw('[data-panel=mkt-gate1-card]')
    }
  }
  function approvals() {
    const groups=bundles().filter(b=>s.publish.filter==='all'||status(b)===s.publish.filter)
    return `<div class="mk-stack" data-panel="mkt-approvals">
      <section class="ops-card mk-stack" data-panel="mkt-review-open-items"><h3>Gate 2 reviews</h3>
      ${queue().map(b=>`<div class="mk-row"><div><h4>${esc(b.key)} · ${b.assets.length-1} slices</h4>
      <small>#${b.id} · v${b.version}</small></div>${primary('open-review-drawer','Review bundle',props({'data-asset-id':b.id}))}</div>`).join('')||empty('No pending Gate 2 approvals. You can still inspect a bundle below.')}</section>
      <section class="ops-card mk-stack" data-panel="mkt-review-bundles"><div class="ops-toolbar">
        <h3>Source bundles (${groups.length})</h3><div class="ops-seg">${toggleButtons('bundle-filter',{all:'All',qa:'QA',banked:'Banked',approved:'Approved'},s.publish.filter)}</div></div>
        ${groups.map(b=>`<div class="mk-row"><div><h4>${esc(b.assets[0].copy.hook)}</h4>
          <small>${esc(b.key)} · ${b.assets.length-1} slices · ${pill(status(b))}</small></div>
          <div class="ops-actions">${button('open-bundle','Workshop',props({'data-id':b.id}))}
          ${button('inspect-bundle',b.approval?'Publish Gate':'Inspect test bundle',props({'data-id':b.id}))}
          ${button('open-review-drawer','Review',props({'data-asset-id':b.id}))}</div></div>`).join('')||empty('No matching bundles.')}
        ${button('new-drafts','Open test Workshop')}
      </section>
      ${s.bundles.some(b=>b.archived)?`<details class="ops-card"><summary>Archived · Audit history</summary>${s.bundles.filter(b=>b.archived).map(b=>`<details><summary>${esc(b.key)}</summary><pre>${json(b.events)}</pre>${b.jobs.map(j=>payload(j)).join('')}</details>`).join('')}</details>`:''}
    </div>`
  }
  function jobList(manual=false) {
    const groups=activeBundle()?[activeBundle()]:bundles()
    const jobs=groups.flatMap(b=>b.jobs.map(j=>({...j,bundle:b}))).filter(j=>(!manual||j.type==='manual')&&(!s.publish.channel||j.platform===s.publish.channel)&&(!s.publish.wave||j.wave===s.publish.wave))
    const waves=[...new Set(groups.flatMap(b=>b.jobs.map(j=>j.wave)).filter(Boolean))]
    return `<div class="mk-stack"><section class="ops-card mk-stack">
      <div class="ops-toolbar"><h3>${manual?'Manual Packets':'Publishing schedule'}</h3><div class="ops-actions">
        ${primary('quick-post','Plan job')}${button('plan-wave','Plan launch wave')}</div></div>
      <div class="ops-actions">
      ${select('job-bundle',{'':'All bundles',...idOptions(bundles(),b=>'Test bundle #'+b.id)},s.smoke||'','Bundle')}
      ${select('job-platform',{'':'All channels',...channels},s.publish.channel,'Posting channel')}
      ${select('job-wave',{'':'All waves',...Object.fromEntries(waves.map(w=>[w,w]))},s.publish.wave,'Wave',disabled(!waves.length))}
      <small>${jobs.length} jobs · ${jobs.filter(j=>j.receipt).length} simulated · ${jobs.filter(j=>j.type==='manual'&&j.state==='approved').length} manual pending</small></div>
      </section>
      ${manual?`<section class="ops-card mk-stack"><h3>Confirmed posts</h3>
        <div class="mk-row"><div><h4>X Article · What changed in the last run?</h4><small>Sample post #1 · published_manual_url_verified</small></div>
          ${button('manual-metrics','Record metrics',' data-job-id="1"')}${s.publish.metrics?'<span role="status" data-manual-metrics-saved="1">Metrics saved</span>':''}</div>
        ${observation(s.posts[0])}${lineage()}</section>`:''}
      <section class="ops-card mk-stack"><h3>${manual?'Manual copy packets':'Standalone Publish Jobs'}</h3>
        ${jobs.map(j=>`<article class="mk-stack mk-divider" data-publish-job-id="${j.id}" data-publish-state="${j.state}">
          <div class="ops-toolbar"><div><h4>#${j.id} ${platform(j.platform)}</h4><small>${list([j.key,j.wave||'Standalone',j.state])}</small></div>
          <div class="ops-actions">${pill(j.receipt?'Simulated post':j.state==='approved'?'Approved · Ready':'Cancelled',j.receipt?'green':'')}
            <span>${esc(j.when.replace('T',' '))} PT</span>
            ${j.state==='approved'?button('reschedule-job','Reschedule',props({'data-job':j.id}))+button('cancel-job','Cancel',props({'data-job':j.id})):''}</div></div>
          ${payload(j,true)}</article>`).join('')||empty('No matching jobs. Send a draft to review, then approve the saved bundle.')}
      </section></div>`
  }
  function accountControls() {
    const p=s.publish
    return `<div class="mk-accounts"><section class="ops-card mk-stack" data-panel="mkt-publish-accounts"><h3>Platform accounts</h3>
      ${Object.entries(formats).map(([k,[name,kind]])=>{
        const health=kind==='manual'?'manual packet':k.startsWith('youtube')?'pending audit':'mock sink'
        return `<article class="mk-row" data-account-slug="sample_${k}" data-health-status="${health.replace(' ','_')}"><div><strong>${name}</strong>
          <p class="ops-muted">${kind==='manual'?'Human-Assisted':kind==='mdx'?'MDX Git PR':'Native API'} · sample_${k}
          ${k.startsWith('youtube')?' · 1,600 units per upload · Private staging only':''}</p></div>
          ${pill(health,health==='pending audit'?'red':'green')}</article>`
      }).join('')}</section>
      <aside class="ops-card mk-stack" data-panel="mkt-publish-controls"><h3>Emergency kill switch</h3>
        <div class="ops-actions">${pill('Automation '+(p.paused?'paused':'active'))}${pill(p.closed?'Gate closed':'Gate open',p.closed?'red':'green')}</div>
        <small>These controls only affect this offline rehearsal.</small>
        <div class="mk-row"><div><p class="cc-label">Level 1</p>Stop all active Content Sling runs. The demo runs finish immediately.</div>${button('stop-runs','Stop current runs')}</div>
        <div class="mk-row"><div><p class="cc-label">Level 2</p>Pause new Content Sling runs.</div>${button('pause-automation','Pause automation',disabled(p.paused))}</div>
        <div class="mk-row"><div><p class="cc-label">Level 3</p>Pause automation and close the publish gate for every account.</div>${button('stop-publishing','Stop publishing',disabled(p.closed),'mk-danger')}</div>
        <div class="ops-actions">${button('resume-automation','Resume automation',disabled(!p.paused||p.closed))}${button('resume-gate','Resume gate (Mike)',disabled(!p.closed))}</div>
      </aside></div>`
  }
  function publishing() {
    const view=s.publish.view
    return `<nav class="mk-publishing-nav" aria-label="Publishing views">${toggleButtons('publishing-view',{...publishTabs,approvals:'Needs Approval ('+queue().length+')'},view)}</nav>
      ${view==='accounts'?accountControls():view==='approvals'?approvals():jobList(view==='manual')}`
  }

  const readings = () => Object.assign({},...s.readings.map(r=>r.counts))
  const countsFor = row => row.id===1?readings():row.metrics||{}
  const ctr = m => m.impressions&&m.clicks!=null?(100*m.clicks/m.impressions).toFixed(1)+'%':'—'
  const median = () => [readings().impressions,157,172].sort((x,y)=>x-y)[1]
  function comparison(row) {
    const value=countsFor(row).impressions
    if(value==null) return '—'
    const ratio=value/median(),high=ratio>=2,low=ratio<=0.5
    return `<span data-outlier="${high?'high':low?'low':'normal'}">${high?'↑ ':low?'↓ ':''}${ratio.toFixed(1)}×</span>`
  }
  function metric(m,key,unit=false) {
    if(m[key]==null&&unit) return ''
    const n=m[key]
    const label=unit&&n!=null?' '+counters[key].toLowerCase().replace(/s$/,n===1?'':'s'):''
    return `<span data-metric="${key}">${n??'—'}${label}</span>`
  }
  function observation(row) {
    const m=countsFor(row)
    return `<div class="ops-actions mk-metrics" data-asset-id="${row.id}">${primaryCounters.map(k=>metric(m,k,true)).join('')} ${ctr(m)} CTR ${comparison(row)}</div>`
  }
  function lineage() {
    const m=readings()
    return `<details><summary>Poll and manual observations · ${s.readings.length} receipts</summary>
      <div class="mk-stack"><p>Each reading is cumulative. A new count replaces the earlier value for that field. Blank fields keep their last observation.</p>
      ${s.readings.map(r=>`<article class="mk-divider" data-receipt-id="${r.id}"><strong>Bronze #${r.id} · ${r.source}</strong>
        <p>Silver · content_performance_snapshot #${r.id}</p><pre>${json(r.counts)}</pre></article>`).join('')}
      <div><strong>Gold · Daily and component totals</strong><pre>${json(m)}</pre></div>
      <div><strong>Component and pattern marts</strong><p>h-studio-highlight · ${m.impressions} impressions · ${m.clicks} clicks · ${ctr(m)} CTR</p>
        <p>Sample report · ${m.impressions+157+172} impressions across three measured posts. Smoke bundles contribute zero.</p></div></div>
    </details>`
  }
  function leaderboard(research=false) {
    return `<section class="ops-card mk-stack" data-panel="${research?'research-winners':'mkt-pattern-leaderboard'}">
      <h3>${research?'Winners &amp; Fatigue':'Pattern leaderboard'}</h3>
      <div data-pattern-id="1"><strong>H-STUDIO-HIGHLIGHT · What changed in the last run?</strong>
      ${observation(s.posts[0])}<small>1 measured post · X Article · Sample observations</small></div>
      ${button('manual-metrics','Record metrics',' data-job-id="1"')}
    </section>`
  }
  function manualForm() {
    return `<form class="mk-stack" data-panel="manual-metrics">
      <p>Sample account · Post #1</p>
      <p>Enter the cumulative counts you see now. Leave unavailable counts blank. A zero records a measured zero.</p>
      ${button('sample-metrics','Use walkthrough values · 947 impressions, 19 comments')}
      <fieldset class="ws-pair">${Object.entries(counters).map(([k,v])=>label(v,input(k,'',' type="number" inputmode="numeric" min="0" step="1" max="'+Number.MAX_SAFE_INTEGER+'"'))).join('')}</fieldset>
      <div class="ops-actions">${button('close-mkt-drawer','Close')}<button type="submit" class="primary" data-act="save-manual-metrics">Save metrics</button></div>
    </form>`
  }
  function saveMetrics(form) {
    const counts={}
    for(const key of Object.keys(counters)) {
      const field=form.elements.namedItem(key)
      if(field.value!=='') {
        const n=+field.value
        if(!Number.isSafeInteger(n)||n<0) return problem('Counts must be nonnegative whole numbers.')
        counts[key]=n
      }
    }
    if(!Object.keys(counts).length) return problem('Add at least one count.')
    const source='manual_metrics_entry'
    const id=record(source,{counts})
    s.readings.push({id,source,counts})
    s.publish.metrics=true
    closeDrawer()
    notice('Metrics saved · '+readings().impressions+' impressions · '+readings().clicks+' clicks')
  }
  const locked = '<span class="mk-lock" role="img" aria-label="Locked"></span>'
  function planRows() {
    const visible=activeBundle()?[activeBundle()]:bundles()
    const assets=visible.flatMap(b=>b.assets.map(a=>({
      id:a.id,key:a.key,platform:a.platform,hook:a.copy.hook,when:a.copy.when,pillar:a.copy.pillar,
      status:a.already?'published':status(b),locked:!!(a.already||b.drained||a.copy.when&&a.copy.when.slice(0,10)<today),
      bundle:b,asset:a
    })))
    return [...(activeBundle()?[]:s.posts),...assets]
  }
  const currentRow = id => planRows().find(r=>r.id===Number(id))
  function filteredRows() {
    const p=s.plan
    return planRows().filter(r=>(!p.search||[r.key,r.hook,r.asset?.copy.meat,r.asset?.pins.map(x=>x.key),r.id===1?'h-studio-highlight':'',platform(r.platform)].join(' ').toLowerCase().includes(p.search.trim().toLowerCase()))&&
        (!p.status||r.status===p.status)&&(!p.platform||r.platform===p.platform))
      .sort((a,b)=>{
        const val=r=>r[p.sort]??countsFor(r)[p.sort]??''
        return p.dir*String(val(a)).localeCompare(String(val(b)),'en',{numeric:true})
      })
  }
  const logo = code => `<span aria-hidden="true" class="mk-logo" data-code="${code}">${code.startsWith('linkedin')?'in':code.startsWith('x_')?'𝕏':code[0]?.toUpperCase()||'S'}</span>`
  function totals(rows) {
    const all=rows.map(countsFor),sum={}
    for(const key of primaryCounters) {
      const observed=all.filter(m=>m[key]!=null)
      if(observed.length) sum[key]=observed.reduce((n,m)=>n+m[key],0)
    }
    const both=all.filter(m=>m.impressions!=null&&m.clicks!=null)
    const ratio=ctr({impressions:both.reduce((n,m)=>n+m.impressions,0),clicks:both.reduce((n,m)=>n+m.clicks,0)})
    return [sum,ratio]
  }
  function cells(m,ratio=ctr(m)) {
    return `<td>${metric(m,'impressions')}</td><td>${metric(m,'clicks')}</td><td>${ratio}</td>${['comments','likes','shares'].map(k=>`<td>${metric(m,k)}</td>`).join('')}`
  }
  function sheetRow(row) {
    const id=String(row.id),p=row.platform
    const attr=props({'data-asset-id':id,'data-locked':row.locked,'data-mkt-inspect':id})
    return `<tr${attr} data-row-color="${row.id%5}">
      <td>${logo(p)} ${p.replaceAll('_',' ')||'Source'}</td>
      <td>${button('inspect',esc(row.hook),attr+props({title:row.hook}))}</td>
      <td>${formats[p]?.[3]||'post'}</td><td>${row.locked?locked:''} ${row.when.slice(0,10)||'Unscheduled'}</td>
      <td><span data-status="${row.status}">${statuses[row.status]}</span></td>
      ${cells(countsFor(row))}<td>${comparison(row)}</td><td>${row.id===1?'H-STUDIO-HIGHLIGHT · '+ctr(countsFor(row)):'—'}</td>
      <td>${button('inspect','›',attr+props({'aria-label':'Inspect '+row.hook}))}</td></tr>`
  }
  function sheet(rows) {
    const p=s.plan
    const columns={platform:'Platform',hook:'Creative test',format:'Format',when:'Publish · PT',status:'Status',impressions:'Impressions',clicks:'Clicks',ctr:'CTR',comments:'Comments',likes:'Likes',shares:'Shares',ratio:'vs. median',pattern:'Pattern CTR',ops:'Ops'}
    const groups=new Map()
    for(const r of rows) {
      const key=r.bundle?'Source · '+r.bundle.assets[0].copy.hook+' · #'+r.bundle.id:pillars[r.pillar]
      if(!groups.has(key)) groups.set(key,[])
      groups.get(key).push(r)
    }
    const sortable=['platform','hook','when','status',...primaryCounters]
    let lastHeading=''
    return `<div class="mk-sheet" data-panel="mkt-testing-sheet" tabindex="0" role="region" aria-label="Creative Testing Sheet">
      <table><thead><tr>${Object.entries(columns).map(([k,t])=>`<th scope="col">${sortable.includes(k)?button('sort',t+(k===p.sort?(p.dir===1?' ↑':' ↓'):''),props({'data-sort':k})):t}</th>`).join('')}</tr></thead>
      <tbody>${[...groups].map(([key,items])=>{
        const [m,ratio]=totals(items),folded=p.folded.includes(key)
        const title=items[0].bundle?'Active Trending Topics &amp; Banked Campaigns':'Evergreen Content Pillars'
        const heading=title!==lastHeading?`<tr class="mk-group"><th colspan="13">${title}</th></tr>`:''
        lastHeading=title
        return `${heading}<tr class="mk-group-head"><th colspan="4">${button('fold',(folded?'▸ ':'▾ ')+esc(key),props({'data-fold':key,'aria-expanded':!folded}))}</th><td>${items.length} asset${items.length===1?'':'s'}</td>
          ${cells(m,ratio)}<td colspan="3"></td></tr>${folded?'':items.map(sheetRow).join('')}`
      }).join('')}</tbody></table>${rows.length?'':empty('No matching assets.')}</div>`
  }
  function slot(row) {
    const m=countsFor(row)
    const attrs=props({'data-asset-id':row.id,'data-locked':row.locked,'data-mkt-inspect':row.id,draggable:!row.locked,title:row.hook,'data-row-color':row.id%5})
    return button('inspect',`<span>${logo(row.platform)} ${esc(row.hook)}</span><small>${row.locked?locked:''} ${statuses[row.status]}</small>
      ${Object.keys(m).length?`<small class="mk-metrics">${primaryCounters.map(k=>metric(m,k,true)).join(' ')} ${m.impressions!=null?comparison(row):''} ${m.clicks!=null?ctr(m)+' CTR':''}</small>`:''}`,attrs,'mk-slot')
  }
  function calendar(rows) {
    const p=s.plan
    const first=p.month?p.day.slice(0,8)+'01':p.day
    const start=dayAt(first,-((new Date(first).getUTCDay()+6)%7)-(p.month?0:7))
    const len=p.month?42:28, banked=rows.filter(r=>!r.when)
    return `<section data-panel="mkt-posting-calendar" class="mk-stack">
      <div class="ops-toolbar"><div class="ops-actions"><div class="ops-seg">${toggleButtons('calendar-span',{weeks:'4 weeks',month:'Month'},p.month?'month':'weeks')}</div>
        ${button('earlier','‹',' aria-label="Previous calendar range"')}<strong>${dayLabel(start)} – ${dayLabel(dayAt(start,len-1))}</strong>
        ${button('later','›',' aria-label="Next calendar range"')}${button('today','Today')}
        ${input('calendar-day',p.day,' type="date" min="2020-01-01" max="2099-12-31" aria-label="Go to date"')}</div>
        ${button('banked-rail',(p.rail?'▾':'▸')+' Banked rail ('+banked.length+')',props({'aria-expanded':p.rail}))}</div>
      <div class="mk-calendar ${p.rail?'with-rail':''}"><div class="mk-days">
        ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>`<span>${day}</span>`).join('')}
        ${Array.from({length:len},(_,i)=>{
          const day=dayAt(start,i),items=rows.filter(r=>r.when.startsWith(day))
          return `<div data-date="${day}" data-locked="${day<today}" data-empty="${!items.length}" data-today="${day===today}">
            <strong>${dayLabel(day)}${day===today?' · Today':''}</strong><div>${items.map(slot).join('')}</div></div>`
        }).join('')}
      </div>${p.rail?`<aside class="ops-card"><h4>Unscheduled / Banked</h4>
        <small>Drag to a day or open a card to choose a date.</small>${banked.map(slot).join('')||empty('No unscheduled assets.')}</aside>`:''}</div>
      <small>Dates use Pacific time. Open a card to change its date with the keyboard.</small></section>`
  }
  function planner() {
    const p=s.plan,rows=filteredRows()
    return `<div class="mk-stack">
      <div class="ops-toolbar"><div class="ops-actions"><div class="ops-seg">${toggleButtons('mkt-mode',{sheet:'Sheet',calendar:'Calendar'},p.mode)}</div>
        ${input('plan-search',p.search,' type="search" placeholder="Search assets, copy or patterns" aria-label="Search assets, copy or patterns"')}
        ${button('filters','Filters',pressed(p.filters))}${button('waves','Waves',pressed(p.waves))}${button('new-drafts','Open test Workshop')}${accent('new-asset','+ New asset')}</div>
        <small>${rows.length} assets · ${today} PT</small></div>
      ${p.filters?`<div class="ops-actions ops-card">${select('plan-status',{'':'All statuses',...statuses},p.status,'Status')}
        ${select('plan-platform',{'':'All platforms',...channels},p.platform,'Platform')}${button('clear-filters','Clear filters')}</div>`:''}
      ${p.waves?`<div class="ops-toolbar ops-card"><div><strong>Launch waves</strong><p>${list(bundles().flatMap(b=>b.jobs.filter(j=>j.wave).map(j=>j.wave+' · '+platform(j.platform))))||'No coordinated posts yet.'}</p></div>${button('plan-wave','Plan launch wave')}</div>`:''}
      ${p.mode==='sheet'?sheet(rows):calendar(rows)}
    </div>`
  }
  function planInspector() {
    const row=currentRow(s.inspected),m=countsFor(row)
    const enabled=!row.locked
    return `<div class="mk-stack" data-panel="mkt-inspector" data-asset-id="${row.id}"><small>${list([pillars[row.pillar],row.key])}</small>
      <h3>${esc(row.hook)}</h3><div>${logo(row.platform)} ${platform(row.platform)} · ${statuses[row.status]}</div>
      ${enabled?`<div class="mk-stack">${label('Publish · PT',input('move-time',row.when,' type="datetime-local" min="'+today+'T00:00"'))}
        <div class="ops-actions">${primary('move','Save date')}${button('unschedule','Clear date',disabled(!row.when))}</div>
        ${row.bundle?.approval?empty('Rescheduling reopens Gate 2.'):''}</div>`:
        `<div>${locked} ${row.when.slice(0,10)} · Locked</div>`}
      <div class="ops-actions">
        ${row.bundle?accent('open-review-drawer','Review',props({'data-asset-id':row.id}))+button('open-bundle','Workshop',props({'data-id':row.id})):''}
        ${button('map','Operating Map')}${row.id===1?button('manual-metrics','Record metrics',' data-job-id="1"'):''}
      </div>
      <section class="ops-card mk-stack"><h4>Performance</h4>
        ${kv([...primaryCounters.map(k=>[counters[k],m[k]??'—']),['CTR',ctr(m)],['Thumbstop','—'],['Hold rate','—'],['CTR · 0–14 days',ctr(m)],['CTR · 15–30 days','—'],['Aggregate CTR',ctr(m)]])}
        ${m.impressions!=null?`<p>${comparison(row)} the median of ${median()} impressions across 3 published X Article posts. Outliers are at least 2× or at most 0.5× the median.</p>`:''}
        <p>CTR uses only observations with both clicks and impressions. A dash means the metric is unavailable.</p></section>
      ${row.id===1?`<section class="ops-card mk-stack"><h4>Components and pattern results</h4><p>H-STUDIO-HIGHLIGHT · rev 1</p>${observation(row)}${lineage()}</section>`:''}
      ${row.asset?`<details class="ops-card"><summary>Post and components</summary><p class="ws-copy">${esc(post(row.asset))}</p>${pinList(row.asset.pins)}</details>`:''}
      <details class="ops-card"><summary>Activity</summary><pre>${json(row.bundle?.events||s.history.filter(h=>h.asset===row.id))}</pre></details>
    </div>`
  }
  function movePost(row,when) {
    if(!row||row.locked||when&&when.slice(0,10)<today) return problem('Choose an unlocked day.')
    if(row.bundle) {
      if(s.edits[row.id]) return problem('Save the Workshop edits first.')
      if(!saveDraft(row.bundle,row.asset,{...row.asset.copy,when})) return
    } else row.when=when
    record('Rescheduled',{asset:row.id,when})
    if(when) s.plan.day=when.slice(0,10)
    s.drawer=null
    draw('[data-mkt-inspect="'+row.id+'"]')
    notice(when?'Moved to '+when.slice(0,10)+'.':'Banked without a posting date.')
  }

  const signalById = id => s.signals.find(x=>x.id===Number(id))
  const topicSignals = topic => topic?topic.ids.map(signalById).filter(x=>x&&x.status!=='Dismissed'):[]
  function newSignal(title,source,text,fields={}) {
    const v={id:++s.signal,title,source,text,pillar:defaultPillar,role:'hook',status:'New',breaking:false,...fields}
    s.signals.unshift(v)
    return v
  }
  function addTopic(title,ids,kind='trending_topic') {
    const t={id:++s.topic,title,ids:[...ids],kind}
    s.topics.unshift(t)
    s.research.topic=t.id
    return t
  }
  function capture() {
    const r=s.research,text=r.input.trim()
    if(!text) return
    if(/^[a-z]+:/i.test(text)&&!/^https?:\/\//i.test(text)) return problem('Paste a public HTTP or HTTPS URL, or enter an idea.')
    const title=/^https?:\/\//i.test(text)?'Inference latency field notes':head(text,80)
    const item=newSignal(title,'Swipe File',text,{pillar:r.pillar,role:r.role,breaking:r.breaking})
    Object.assign(r,{latest:item.id,input:'',only:false,status:'New',view:'0',filter:'',timing:'',stream:''})
    draw('[aria-label="Quick capture"]')
    notice('Saved to Swipe File · Links stay offline')
  }
  function researchInbox() {
    const r=s.research,t=activeTopic(),src=topicSignals(t)
    const items=s.signals.filter(i=>i.status===r.status&&(!r.only||t?.ids.includes(i.id))&&(!r.stream||i.source===r.stream)
      &&(!r.filter||i.pillar===r.filter)&&(!r.timing||r.timing===(i.breaking?'Breaking':'Evergreen')))
    return `<section class="ops-card mk-stack" data-panel="research-inbox">
      <div class="ops-actions">
        ${select('topic',{'0':'Active topics & pillars',...idOptions(s.topics,t=>t.title+' · '+t.ids.length+' attached')},r.topic,'Active topic')}
        ${check('topic-only',r.only,'Topic only',disabled(!t))}
        ${button('sweep','Run 2-stage sweep',disabled(!t||!src.length||s.publish.paused))}
        ${primary('workshop','Launch Workshop',disabled(!src.length||s.publish.paused))}
        <small>${t?src.length+' of '+t.ids.length+' eligible for Workshop':'Choose a topic for Workshop.'}</small>
      </div>
      ${t?.sweep?`<details><summary role="status">Reviewed internal evidence and watched sources</summary>
        <p>Scripted sweep · Job #${t.sweep.job} · Internal review #${t.sweep.internal} · External review #${t.sweep.external}</p>
        ${src.map(x=>`<p>${list([x.source,x.title,x.text])}</p>`).join('')}</details>`:''}
      <div class="ops-actions mk-divider">${toggleButtons('queue',{New:'New',Shortlisted:'Shortlisted',Promoted:'Promoted',Dismissed:'Dismissed'},r.status)}
        ${select('signal-filter',{'':'All pillars',...pillars},r.filter,'Filter by pillar')}
        ${select('timing',{'':'All timing',Breaking:'Breaking',Evergreen:'Evergreen'},r.timing,'Timing')}
        ${button('clear-stream','All streams',disabled(!r.stream))}
      </div><div class="ops-actions">
        <code>${r.selected.length} / 5</code>${button('group','Activate topic / pillar',disabled(!r.selected.length))}${button('bundle','Bundle into 1 Source Brief',disabled(!r.selected.length))}
      </div>
      ${items.map(i=>`<article class="mk-row" data-signal="${i.id}">
        ${check('signal',r.selected.includes(i.id),`<span><strong>${esc(i.title)}</strong><small>${list([i.text.replace(/^https?:\/\//,''),i.breaking?'Breaking':'Evergreen',i.source])}</small></span>`,props({value:i.id})+disabled(r.selected.length>=5&&!r.selected.includes(i.id)||r.status==='Dismissed'))}
        <div class="ops-actions">
          ${i.status==='Dismissed'?button('restore-signal','Restore'):`${button('promote','Promote to Plan')}${button('attach-signal','Attach to Existing')}
          ${button('extract','Extract to Vault')}${i.status!=='Shortlisted'?button('shortlist','Shortlist'):button('restore-signal','Return to New')}${button('dismiss','Dismiss')}`}
        </div></article>`).join('')||empty('No matching signals.')}
    </section>`
  }
  function research() {
    const r=s.research,b=activeBundle()
    if(b) {
      const t=s.topics.find(t=>t.id===b.topic)
      return `<section class="ops-card mk-stack" data-panel="smoke-research">
        ${t?`<p data-topic-id="${t.id}">Topic #${t.id} · active</p><h3>${esc(t.title)}</h3>`:empty('No topic is attached to this test source.')}
        <h4>Signals linked to the source</h4>${b.signals.map(id=>`<div class="mk-row" data-signal-id="${id}">#${id} · ${esc(signalById(id).title)}</div>`).join('')||empty('No signals linked.')}
        <div class="ops-toolbar"><strong>Workshop source #${b.id} · ${esc(b.assets[0].copy.hook)}</strong>${button('open-bundle','Open in Workshop',props({'data-id':b.id}))}</div>
      </section>`
    }
    const streams=['VoC','Trends','GSC','Loop','Swipe File']
    return `<section class="mk-stack" data-panel="research-signals">
      <div class="mk-streams">${streams.map(key=>{
        const n=s.signals.filter(i=>i.source===key).length
        return `<div class="ops-card mk-stack"><div class="ops-toolbar">${button('stream',key,props({'data-stream':key})+pressed(r.stream===key))}<strong>${n}</strong></div>
          <div class="ops-toolbar"><small>${key==='Swipe File'?'Manual':r.synced.includes(key)?'● Synced':n?'● Current':'No sync'}</small>
          ${button('sync','Sync',props({'data-stream':key,'aria-label':'Sync '+key+' sample'}))}</div></div>`
      }).join('')}</div>
      <div class="ops-card ops-actions mk-capture">
        ${input('capture',r.input,' aria-label="Quick capture" placeholder="Paste a public URL or write an idea…" maxlength="1500"')}
        ${select('capture-pillar',pillars,r.pillar,'Capture pillar')}${select('capture-role',roles,r.role,'Pattern')}
        ${check('breaking',r.breaking,'Breaking')}${primary('capture','Save to Swipe File',disabled(!r.input.trim()))}${button('extract-last','Extract to Vault',disabled(!r.latest))}
      </div>
      <nav class="ops-actions" aria-label="Research views">${toggleButtons('research-view',{0:'Signals Inbox',1:'Winners & Fatigue',2:'SEO / GSC Index Watch',3:'Sources & Watchlist'},r.view)}</nav>
      ${r.view==='0'?researchInbox():r.view==='1'?leaderboard(true):r.view==='2'?`<section class="ops-card mk-stack"><h3>SEO / GSC Index Watch</h3>
        ${s.posts.filter(p=>p.status==='published').map(p=>`<div class="mk-row"><strong>${esc(p.hook)}</strong>
          ${r.indexed.includes(p.id)?pill('Sample indexed','green'):button('index-check','Inspect sample',props({'data-id':p.id}))}</div>`).join('')}</section>`:
        `<section class="ops-card mk-stack"><h3>Sources &amp; Watchlist</h3>${s.signals.map(i=>`<div class="mk-row"><span>${list([i.source,i.title])}</span>${button('stream','See stream',props({'data-stream':i.source}))}</div>`).join('')}</section>`}
    </section>`
  }
  function groupForm() {
    const r=s.research
    return `<div class="mk-stack">${r.selected.map(id=>`<div class="ops-card"><strong>${esc(signalById(id).title)}</strong><p>${esc(signalById(id).text)}</p></div>`).join('')}
      ${label('Grouping',select('grouping',{trending_topic:'Active Trending Topic',pillar_initiative:'Evergreen Content Pillar',event_campaign:'Event Campaign',...Object.fromEntries(s.topics.map(t=>['id:'+t.id,t.title]))},r.grouping,'Grouping'))}
      ${r.grouping.startsWith('id:')?'':label('Group title',input('group-title',r.group,' aria-label="Group title" maxlength="150"'))}
      ${primary('apply-signal','Apply')}</div>`
  }
  function sweep(t) {
    const job=record('research_sweep',{topic:t.id,signals:t.ids})
    t.sweep={job,internal:record('research_sweep_internal',{job}),external:record('research_sweep_external',{job})}
  }
  function launchWorkshop(t) {
    const signals=topicSignals(t)
    if(!signals.length||s.publish.paused) return problem('Select an active topic and resume automation first.')
    if(!t.sweep) sweep(t)
    const source=signals.map(i=>i.title+' · '+i.text).join('\n')
    const b=makeBundle({title:t.title,text:source,source:signals.map(x=>'research_signal:'+x.id).join(', '),origin:'brief',
      pillar:signals[0].pillar,targets:['linkedin_personal','x_post'],topic:{...t,ids:signals.map(i=>i.id)},generate:true})
    const id=record('workshop_synthesis',{topic:t.id,signals:b.signals,bundle:b.id,sweep:t.sweep})
    b.events.unshift({id,action:'Workshop synthesis',...t.sweep})
    for(const a of b.assets) {
      for(const step of ['draft','gate1']) s.tasks.push({id:2000+s.tasks.length+1,title:(step==='draft'?'Draft · ':'Clear claim · ')+a.copy.hook,bundleId:b.id,assetId:a.id,step})
    }
    signals.forEach(i=>i.status='Promoted')
    showDraft(b)
    draw('[data-panel=mkt-workshop]')
    notice('Brief saved · '+b.assets.length*2+' Content Engine tasks added in Operations')
  }
  function newPatternForm() {
    const d=s.pattern
    return `<div class="mk-stack">${label('Component kind',select('pattern-role',roles,d.role,'Component kind',disabled(d.key)))}
      ${label('Title',input('pattern-title',d.title,' maxlength="120"'))}
      ${label('Body',area('pattern-body',d.text,6,' maxlength="2500"'))}
      ${primary('pattern-save',d.key?'Save revision':'Save pattern')}</div>`
  }
  function savePattern() {
    const d=s.pattern
    if(!d.title.trim()||!d.text.trim()) return problem('Enter a title and body.')
    const p=s.patterns.find(p=>p.key===d.key)
    if(p) { p.versions.push({title:d.title,text:d.text});p.title=d.title;p.text=d.text }
    else s.patterns.unshift(newPattern(d.role[0]+'-'+slug(d.title)+'-'+s.patterns.length,d.role,d.title,d.text,d.origin))
    Object.assign(s.vault,{shelf:'pattern_skill',search:'',filter:'active',kind:''})
    s.tab='vault';s.drawer=null
    draw('[data-vault-shelf=pattern_skill]')
    notice(p?'Revision saved. Earlier drafts keep their pinned revision.':'Pattern saved')
  }
  function patternCard(p) {
    const n=bundles().flatMap(b=>b.assets).filter(a=>a.pins.some(pin=>pin.key===p.key)).length
    return `<article class="ops-card mk-row" data-component-key="${esc(p.key)}"><div class="mk-stack">
      <div>${pill(roles[p.role],p.role==='cta'?'green':'red')} <code>${esc(p.key.toUpperCase())} r${p.versions.length}</code></div>
      <h4>${esc(p.title)}</h4><p>${esc(p.text)}</p><small>Pattern · ${esc(p.origin)} · ${n} uses</small></div>
      <div class="ops-actions"><details><summary>Revisions</summary>${p.versions.map((v,i)=>`<p>r${i+1} · ${list([v.title,v.text])}</p>`).join('')}</details>
      ${button('pattern-edit','Edit')}${button('retire',p.retired?'Restore':'Retire')}
      ${p.retired?'':button('use-pattern','Use in Workshop')}</div></article>`
  }
  function vault() {
    const v=s.vault, clips=v.shelf==='media_asset',all=clips?s.media.assets:s.patterns
    const entries=all.filter(p=>(v.filter==='all'||(v.filter==='retired')===p.retired)&&
      (!v.search||[p.title,p.text,p.key].join(' ').toLowerCase().includes(v.search.toLowerCase())))
    const matches=entries.filter(p=>!v.kind||p.role===v.kind)
    const choices=Object.fromEntries(Object.entries(clips?mediaKinds:roles).map(([k,t])=>[k,t+'s '+entries.filter(p=>p.role===k).length]))
    return `<section class="ops-card mk-stack"><strong>Test library · Changes stay in the test workspace.</strong>
      <div class="mk-shelves">${Object.entries({pattern_skill:'Patterns, frameworks & skills',media_asset:'Media clips, visuals & sales cards'}).map(([k,t],i)=>
        button('vault-shelf',`<span>Shelf ${i+1}</span>${esc(t)}`,pressed(v.shelf===k)+props({'data-vault-shelf':k}))).join('')}</div>
      <div class="ops-toolbar"><div class="ops-actions">${input('vault-search',v.search,' type="search" placeholder="Search by name, text or key" aria-label="Search by name, text or key"')}
      <div class="ops-seg">${toggleButtons('vault-filter',{active:'Active',retired:'Retired',all:'All'},v.filter)}</div></div>
      ${clips?accent('open-media','+ Add media'):accent('pattern-new','+ New pattern')}</div>
      <div class="ops-actions mk-kinds">${toggleButtons('vault-kind',{'':'All '+entries.length,...choices},v.kind)}</div>
    </section>
    <h3>${clips?'Media &amp; 1:1 sales cards':'Test patterns &amp; skills'} <small>${matches.length} of ${entries.length}</small></h3>
    ${!clips&&!activeBundle()?leaderboard():''}
    <div class="${clips?'mk-clip-grid':'mk-stack'}">${matches.map(clips?mediaCard:patternCard).join('')||empty(clips?'Save a cut or brand visual in Media Studio.':'No matching patterns.')}</div>`
  }

  const currentSource = () => getSource(s.media.source)
  const rangeLabel = (from,to) => from.toFixed(2)+'s – '+to.toFixed(2)+'s'
  function wordsFor(source) {
    const words=source.text.split(/\s+/).filter(Boolean)
    return words.map((text,i)=>({text,start:i*source.duration/words.length,end:(i+1)*source.duration/words.length}))
  }
  function suggestions(source) {
    const words=wordsFor(source), n=Math.ceil(words.length/5),out=[]
    for(let i=0;n&&i<words.length;i+=n) {
      const group=words.slice(i,i+n)
      out.push({text:group.map(w=>w.text).join(' '),start:group[0].start,end:group.at(-1).end})
    }
    return out
  }
  function auditRows(output) {
    const silent=!!output.visual
    const known=output.parts?.every(p=>getSource(p.source)?.fixture)
    const aligned=output.parts?.every(p=>{
      const words=wordsFor(getSource(p.source))
      return words.some(w=>Math.abs(w.start-p.start)<0.001)&&words.some(w=>Math.abs(w.end-p.end)<0.001)
    })
    return [
      ['geometry fps',known,silent?'missing audio stream':known?'360×640 @ 30 fps · Sample master':'Frame rate unknown for this local file.'],
      ['loudness lufs',known,silent?'Cannot measure loudness. Clip has no audio stream.':known?'Sample audit · Audio track present':'A loudness reading is unavailable.'],
      ['dead air hook',known,silent?'Cannot measure dead air. Clip has no audio stream.':known?'Sample audit · No pause at the start':'Silence detection requires the media worker.'],
      ['safe margins',true,'Sample safe zone · No additional overlay'],
      ['word boundary',aligned,aligned?'Both cuts align with transcript words.':'Align the selection to transcript words.'],
      ['brand tokens',true,'Studio palette']
    ]
  }
  function auditPanel(output) {
    const rows=output?auditRows(output):[]
    return `<div class="mk-stack" data-panel="media-audit"><h4>6-point audit · ${rows.length?rows.filter(r=>r[1]).length+'/6 passed':'Not run'}</h4>
      ${rows.map(([name,passed,detail])=>`<div class="ms-finding" data-passed="${!!passed}"><strong>${passed?'✓':'!'} ${name}</strong><small>${esc(detail)}</small></div>`).join('')}
      <small>Playback follows the chosen ranges. Audit readings are scripted for the sample recording.</small></div>`
  }
  function saveOutput(data) {
    const m=s.media,id='media-'+(m.assets.length+1)
    const output={...data,id,key:data.role[0]+'-'+id,retired:false}
    output.passed=auditRows(output).every(r=>r[1])
    output.receipt=record(data.action,{id,parts:data.parts,passed:output.passed})
    m.assets.push(output)
    return output
  }
  function cutMedia(batch) {
    const m=s.media,src=currentSource()
    const ranges=batch?suggestions(src).filter((c,i)=>m.checked.includes(i)):[{start:m.start,end:m.end}]
    if(!ranges.length) return
    let held=0
    for(const r of ranges) {
      const part={source:src.id,start:r.start,end:r.end}
      const text=r.text||wordsFor(src).filter(w=>w.start>=r.start-.001&&w.end<=r.end+.001).map(w=>w.text).join(' ')
      const output=saveOutput({role:m.role,action:'chop',parts:[part],title:text||rangeLabel(r.start,r.end),shape:m.shape})
      m.output=output.id
      if(output.passed&&roles[m.role]) m.slots[m.role]=output.id
      if(!output.passed) held++
    }
    m.status=ranges.length+' clip'+(ranges.length===1?'':'s')+' cut · '+held+' quarantined'
    draw('[data-panel=media-audit]')
  }
  function video(output,controls=true) {
    const first=output.parts[0]
    const source=getSource(first.source)
    return `<video playsinline preload="metadata"${controls?' controls':''} data-media-sha="${output.id}" data-timeline="${output.id}" src="${esc(source.url)}#t=${first.start}" aria-label="${esc(output.title)}"></video>`
  }
  function mediaCard(item) {
    return `<article class="ops-card mk-stack" data-component-kind="${item.role}" data-component-key="${item.key}">
      <div>${pill(mediaKinds[item.role])} <code>${item.key.toUpperCase()} r1</code></div><h4>${esc(item.title)}</h4>
      ${item.visual?`<img data-media-sha="${item.id}" alt="${esc(item.title)}" src="${item.visual}">`:video(item)}
      ${pill(item.passed?'Audit passed':item.visual?'Silent visual':'Quarantined',item.passed?'green':'red',props({'data-audit-passed':!!item.passed}))}
      <div class="ops-actions">${button('open-output','Open in Media Studio',props({'data-output':item.id}))}
        ${button('retire',item.retired?'Restore':'Retire',props({'data-output':item.id}))}</div>
      <details><summary>Audit · Receipt #${item.receipt}</summary>${auditPanel(item)}</details></article>`
  }
  const ratioControls = () => `<div class="ops-actions">${toggleButtons('shape',{'9:16':'9:16','16:9':'16:9'},s.media.shape)}</div>`
  function footage() {
    const m=s.media,src=currentSource(),words=wordsFor(src)
    const ready=m.transcribed.includes(src.id),found=m.found.includes(src.id)
    const cuts=m.assets.filter(o=>o.action==='chop'),result=cuts.find(o=>o.id===m.output)
    const current=words.filter(w=>w.start>=m.start-.001&&w.end<=m.end+.001)
    const clips=suggestions(src)
    return `<div class="ms-grid">
      <aside class="mk-stack ms-inbox"><h3>Raw footage</h3>
      <input hidden type="file" data-act="media-upload" accept="video/*,audio/*">
      ${button('media-drop','<strong>Upload or drop footage</strong><small>Video or audio · Local only</small>','','ms-drop')}
      <div class="ops-actions">${toggleButtons('folder',{Inbox:'Inbox',Cuts:'Cuts'},m.folder)}</div>
      ${m.folder==='Inbox'?m.sources.map(item=>button('recording',`<strong>${esc(item.name)}</strong><small>${item.duration.toFixed(2)}s · ${item.fixture?'Sample':'Local'}</small>`,props({'data-media-sha':item.id})+pressed(src===item))).join(''):
         cuts.map(o=>button('open-output',esc(o.title),props({'data-output':o.id}))).join('')||empty('No cuts yet.')}
      ${button('recording-workshop','Slice this recording')}
      </aside>
      <section class="ms-stage mk-stack"><div class="ops-toolbar"><h3>${esc(src.name)}</h3>${ratioControls()}</div>
        <video controls playsinline preload="metadata" src="${esc(src.url)}" aria-label="Recording preview" data-media-sha="${src.id}" data-profile="${src.audio?'audio':'video'}"></video>
        <div class="ops-actions"><strong data-duration>${(m.end-m.start).toFixed(2)}s</strong>${m.shape} crop · ${current.length} selected words</div>
        ${pair(...['start','end'].map((k,i)=>label(`<span data-time="${k}">${i?'Out':'In'} · ${m[k].toFixed(2)}s</span>`,
          input('trim-'+k,m[k],' type="range" min="0" max="'+src.duration+'" step="0.01"'))))}
        <div class="ops-toolbar"><h4>Transcript</h4>${button('media-preview','Play selection')}</div>
        ${!src.fixture?label('Paste your transcript · Approximate word times',area('local-transcript',src.text,3,' maxlength="6000"')):empty('Sample transcript and word times. Shift-click another word to extend a cut.')}
        ${ready?`<div class="ms-words">${words.map((w,i)=>button('word',esc(w.text),props({'data-word':i})+pressed(current.includes(w)))).join(' ')}</div>`:''}
        <div class="ops-actions">${button('media-transcribe',ready?'Transcribe again':'Transcribe')}${button('media-find','Find clips',disabled(!ready))}</div>
        ${found?`<h4>Clip-Finder · ${clips.length} suggestions</h4>${clips.map((c,i)=>`<div class="ms-suggestion">
          <label class="ws-check"><input type="checkbox" data-approve="clip-${i+1}" name="approve-clip" value="${i}" aria-label="Approve clip ${i+1}"${checked(m.checked.includes(i))}></label>
          ${button('clip',`<strong>Segment ${i+1} · ${esc(c.text)}</strong><small>${rangeLabel(c.start,c.end)}</small><span>Overlay · ${esc(c.text)}</span>`,
            props({'data-clip':'clip-'+(i+1)})+pressed(m.start===c.start&&m.end===c.end))}</div>`).join('')}`:''}
      </section>
      <aside class="ms-inspect mk-stack"><h3>Cut &amp; route</h3>
        ${label('Save to',select('media-role',Object.fromEntries(Object.entries(mediaKinds).filter(([k])=>k!=='visual').map(([k,t])=>[k,'Vault · '+t])),m.role,'Save to',' data-act="media-destination"'))}
        ${accent('media-chop','Chop selection',disabled(!src.duration))}
        ${button('media-batch','Chop All Approved · '+m.checked.length,disabled(!m.checked.length))}
        ${cuts.length?label('Preview cut',select('cut',idOptions(cuts,x=>x.key+' · '+head(x.title,40)),m.output,'Preview cut',' data-act="media-output"')):''}
        ${result?video(result)+button('media-audit','Audit cut'):''}
        ${auditPanel(result)}
      </aside>
    </div>`
  }
  const stitchKey = () => Object.keys(roles).map(k=>s.media.slots[k]||'').join('/')+'/'+s.media.shape
  const cachedStitch = () => s.media.assets.find(o=>o.permutation===stitchKey())
  function stitcher() {
    const m=s.media,output=cachedStitch()
    const ready=Object.keys(roles).every(k=>getOutput(m.slots[k])?.passed)
    return `<div class="ms-grid ms-wide"><section class="ms-stage mk-stack"><div class="ops-toolbar"><h3>Hook × Meat × CTA</h3>${ratioControls()}</div>
      <div class="ms-slots">${Object.entries(roles).map(([k,name])=>{
        const options=m.assets.filter(o=>o.role===k&&o.passed&&!o.retired)
        return `<div class="mk-stack"><h4>${name}</h4>${options.map(o=>button('slot',video(o,false)+esc(o.title)+`<small>${o.key}</small>`,props({'data-slot':k,'data-output':o.id})+pressed(m.slots[k]===o.id))).join('')||
          button('cut-role','Cut a '+name+' clip',props({'data-role':k}))}</div>`
      }).join('')}</div>
      ${output?`<strong>Cached · ${esc(output.title)}</strong>${video(output)}
        `:empty('Choose one audited cut for each role. The demo plays the ranges in order.')}
      </section><aside class="ms-inspect mk-stack"><h3>Stitch &amp; route</h3>
        <p>Save to · Vault · Proof clip</p>${accent('media-stitch',output?'Use cached stitch':'Stitch',disabled(!ready))}
        ${auditPanel(output)}</aside></div>`
  }
  function brandPreview() {
    const m=s.media,v=m.brand
    return `<div class="mk-brand" data-style="${m.composition}"><code>${esc(v.tag)}</code><strong>${esc(v.calloutStat)}</strong>
      <p>${esc(v.quote)}</p><code>${esc(v.attribution)}</code></div>`
  }
  function brandStudio() {
    const m=s.media,v=m.brand,item=getOutput(m.rendered)
    return `<div class="ms-grid ms-wide"><section class="ms-stage mk-stack"><h3>Brand Visuals · Remotion</h3>
      <div class="ops-actions">${toggleButtons('composition',{BenchmarkCard:'BenchmarkCard',ProofCallout:'ProofCallout'},m.composition)}</div>
      <div class="ms-fields ws-pair">${Object.entries({tag:'Tag',calloutStat:'Result',quote:'Quote',attribution:'Attribution'}).map(([k,name])=>label(name,input(k,v[k],' maxlength="'+(k==='quote'?100:28)+'"'))).join('')}</div>
      ${brandPreview()}<small>Local still preview. The original smoke test renders a silent Remotion composition.</small>
      </section><aside class="ms-inspect mk-stack"><h3>Render &amp; route</h3>${button('media-remotion','Dry run')}
      <p>Save to · Vault · Brand visual</p>${accent('media-render','Render &amp; save')}
      ${item?`<img class="ms-output" src="${item.visual}" alt="${esc(item.title)}">
      <a download="${item.title}.${item.ext}" href="${item.visual}">Download still</a>`:''}${auditPanel(item)}</aside></div>`
  }
  function renderStill() {
    const m=s.media,v=m.brand
    const accent=m.composition==='ProofCallout'?'#ff5c28':'#3ed6c3'
    const split=(text,n)=>Array.from({length:Math.ceil(text.length/n)},(_,i)=>text.slice(i*n,(i+1)*n))
    const lines=(arr,x,y,size)=>arr.map((text,i)=>`<text x="${x}" y="${y+i*(size+14)}" font-size="${size}">${esc(text)}</text>`).join('')
    const markup=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
       <rect width="1080" height="1920" fill="#fff"/><g fill="#101820" font-family="sans-serif">
       <rect x="70" y="654" width="18" height="225" fill="${accent}"/>
       ${lines([v.tag],76,165,32)}${lines(split(v.calloutStat,14),114,742,64)}${lines(split(v.quote,28),76,984,34)}
       ${lines([v.attribution],76,1730,30)}</g></svg>`
    const img='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup)
    const item=saveOutput({action:'render',role:'visual',visual:img,title:m.composition,ext:'svg'})
    m.rendered=item.id
    const image=new Image()
    image.onload=()=>{
      const canvas=document.createElement('canvas')
      canvas.width=1080;canvas.height=1920
      const ctx=canvas.getContext('2d')
      if(!ctx) return
      ctx.drawImage(image,0,0)
      item.visual=canvas.toDataURL('image/png');item.ext='png'
      if(m.rendered!==item.id||!host?.isConnected) return
      const link=host.querySelector('.ms-inspect [download]')
      if(link) {link.href=item.visual;link.download=item.title+'.png'}
    }
    image.src=img
  }
  function mediaStudio() {
    const m=s.media
    return `<div class="mk-stack" data-panel="media-studio" data-shape="${m.shape}">
      <div class="ops-toolbar"><div class="ops-actions">${Object.entries({chop:'Chop & Inbox',stitch:'Permutation Stitcher',brand:'Brand Visuals'}).map(([k,t])=>button('media-mode-'+k,esc(t),pressed(m.mode===k))).join('')}</div>
      ${button('media-tools','Verify tools')}</div>
      <p role="status" class="ms-progress">${esc(m.status||'Test library · Local playback and scripted audit')}</p>
      ${m.mode==='chop'?footage():m.mode==='stitch'?stitcher():brandStudio()}</div>`
  }
  function openRecording(id) {
    const src=getSource(id)
    Object.assign(s.media,{mode:'chop',source:id,start:0,end:src.duration,anchor:0,checked:[],status:'',folder:'Inbox'})
    s.tab='media';s.drawer=null;s.review=null
  }
  function chooseRange(start,end) {
    const m=s.media
    m.start=start;m.end=end
    m.anchor=start
  }
  function playRanges(player,parts) {
    if(!parts.length||!player) return
    const key=Symbol()
    player.sequence=key
    let index=0
    const begin=()=>{
      const target=parts[index],src=getSource(target.source)
      if(player.getAttribute('src').split('#')[0]!==src.url) player.src=src.url
      player.currentTime=target.start
      if(!player.paused) return
      player.autoplayRange=true
      const promise=player.play()
      if(promise) promise.catch(err=>{
        if(player.sequence!==key) return
        player.autoplayRange=false
        if(player.isConnected&&err.name!=='AbortError') problem('Playback unavailable for this file.')
      })
    }
    const step=()=>{
      if(player.sequence!==key) return
      if(!player.isConnected) {player.pause();return}
      if(player.seeking) {requestAnimationFrame(step);return}
      if(player.currentTime>=parts[index].end-.005||player.ended) {
        if(++index===parts.length) {
          player.pause()
          player.currentTime=parts.at(-1).end
          return
        }
        begin()
      }
      if(!player.paused||player.seeking) requestAnimationFrame(step)
    }
    begin()
    requestAnimationFrame(step)
  }
  function mediaAction(act,el,e) {
    const m=s.media,src=currentSource()
    if(act.startsWith('media-mode-')) {
      m.mode=act.slice(11)
      m.status=''
      draw('[data-act="'+act+'"]')
      return
    }
    switch(act) {
      case 'media-preview': return playRanges(host.querySelector('.ms-stage video'),[{source:src.id,start:m.start,end:m.end}])
      case 'media-tools': return notice('Local playback · '+(host.querySelector('video')?.canPlayType('video/mp4')||'Check browser support')+' · Sample audits · No server')
      case 'media-drop': host.querySelector('[data-act=media-upload]').click();return
      case 'recording':openRecording(el.dataset.mediaSha);break
      case 'folder':m.folder=el.dataset.folder;break
      case 'shape':m.shape=el.dataset.shape;break
      case 'recording-workshop':
        Object.assign(s.ws,{path:'slice',origin:'recording'})
        s.ws.sources.recording={title:src.fixture?'Customer interviews':src.name,text:src.text,published:!!src.fixture,recording:src.id}
        s.tab='workshop';draw('[data-panel=mkt-workshop]');return
      case 'media-transcribe':
      case 'media-find':
        if(!src.text.trim()) return problem('Add a transcript for your own recording.')
        if(!m.transcribed.includes(src.id)) m.transcribed.push(src.id)
        if(!m.found.includes(src.id)) m.found.push(src.id)
        record('clip_finder',{source:src.id,candidates:suggestions(src).length})
        m.status='Found '+suggestions(src).length+' clip candidates'
        break
      case 'word': {
        const word=wordsFor(src)[+el.dataset.word],anchor=e.shiftKey?m.anchor:word.start
        chooseRange(Math.min(anchor,word.start),Math.max(anchor+src.duration/wordsFor(src).length,word.end))
        m.anchor=anchor
        break
      }
      case 'clip': {
        const i=+el.dataset.clip.slice(5)-1,c=suggestions(src)[i]
        chooseRange(c.start,c.end)
        if(i<3) m.role=Object.keys(roles)[i]
        break
      }
      case 'media-chop': case 'media-batch':return cutMedia(act==='media-batch')
      case 'media-audit':
        m.status=getOutput(m.output)?.passed?'Passed all six checks':'Quarantined. Check the findings.'
        record('media_audit',{output:m.output})
        break
      case 'slot':m.slots[el.dataset.slot]=el.dataset.output;break
      case 'cut-role': {
        const k=el.dataset.role,c=suggestions(src)[Object.keys(roles).indexOf(k)]
        m.mode='chop';m.role=k
        if(c) chooseRange(c.start,c.end)
        m.status='Chop selection to save this '+roles[k]+' cut.'
        break
      }
      case 'media-stitch': {
        const parts=Object.keys(roles).flatMap(role=>getOutput(m.slots[role]).parts)
        const cached=cachedStitch()
        if(cached) {cached.retired=false;record('stitch',{cache_hit:true,output:cached.id})}
        else saveOutput({action:'stitch',permutation:stitchKey(),parts,role:'proof_clip',title:'Hook × Meat × CTA · '+parts.reduce((n,p)=>n+p.end-p.start,0).toFixed(2)+'s'})
        m.status=cached?'Reused cached permutation':'Stitched and audited permutation'
        break
      }
      case 'composition':m.composition=el.dataset.composition;m.rendered=null;m.status='';break
      case 'media-remotion':case 'media-render':
        if(!Object.values(m.brand).every(x=>x.trim())) return problem('Fill in all four brand fields.')
        m.status='Brand lock and composition props passed'
        if(act==='media-render') {renderStill();m.status='Saved brand visual · Silent preview held for audio'}
        break
      case 'open-output': {
        const o=getOutput(el.dataset.output)
        s.tab='media'
        if(o.visual) {m.mode='brand';m.rendered=o.id;m.composition=o.title}
        else if(o.permutation) {
          m.mode='stitch'
          const [hook,meat,cta,...shape]=o.permutation.split('/')
          m.slots={hook,meat,cta};m.shape=shape.join('/')
        } else {const p=o.parts[0];openRecording(p.source);chooseRange(p.start,p.end);m.output=o.id;m.role=o.role}
        draw('[data-panel=media-audit]');return
      }
      default:return
    }
    draw()
    if(act==='word'||act==='clip') {
      const player=host.querySelector('.ms-stage video')
      if(player) player.currentTime=m.start
    }
  }
  async function uploadFile(file,workshopUpload) {
    if(!file) return
    const state=s
    const isText=/\.(txt|md|mdx|srt|vtt)$/i.test(file.name)
    if(isText&&workshopUpload) {
      if(file.size>500000) return problem('Use a text file below 500 KB.')
      const text=await file.text()
      if(s!==state) return
      s.ws.sources.upload={title:file.name,text:text.slice(0,45000),published:false}
      if(host?.isConnected) {draw();notice(text.length>45000?'Loaded the first 45,000 characters.':'Source text loaded')}
      return
    }
    if(!/^(audio|video)\//.test(file.type)||file.size>512*1024*1024) return problem('Use a playable video or audio file up to 512 MiB.')
    const preview=document.createElement('video')
    const url=URL.createObjectURL(file)
    preview.onerror=()=>{URL.revokeObjectURL(url);if(state===s) problem('This file cannot be played in the browser.')}
    preview.onloadedmetadata=()=>{
      if(state!==s||!Number.isFinite(preview.duration)||preview.duration<=0) {
        URL.revokeObjectURL(url)
        if(s===state) problem('This recording needs a finite duration.')
        return
      }
      const item={url,id:'recording-'+s.media.sources.length,name:file.name,text:'',duration:preview.duration,audio:file.type.startsWith('audio/')}
      s.media.sources.push(item)
      if(workshopUpload) s.ws.sources.upload={recording:item.id,title:item.name,text:'',published:false}
      else if(s.tab==='media') openRecording(item.id)
      if(host?.isConnected) {draw();notice('Uploaded '+file.name+' · Paste your transcript')}
    }
    preview.src=url
  }

  function workshopAction(act,el) {
    const w=s.ws,b=currentBundle()
    switch(act) {
      case 'path':w.path=el.dataset.path;w.inspect=false;break
      case 'origin':
        w.origin=el.dataset.origin
        if(w.origin==='existing'&&!b) starter()
        break
      case 'sample-upload':
        w.sources.upload={recording:sample.id,title:'Customer interviews',text:sample.text,published:false}
        break
      case 'platform': {
        const k=el.dataset.platform
        w.targets=w.targets.includes(k)?w.targets.filter(x=>x!==k):[...w.targets,k]
        break
      }
      case 'workshop-add-pattern':
        if(w.picker&&!w.pins.includes(w.picker)) w.pins.push(w.picker)
        w.picker=''
        draw('[data-act=workshop-pattern]')
        return
      case 'remove-pattern':w.pins=w.pins.filter(x=>x!==el.dataset.patternKey);break
      case 'workshop-slice':return slice()
      case 'slice-again':w.path='slice';w.origin='existing';w.inspect=false;break
      case 'workshop-anchor':w.asset=b.id;break
      case 'draft':w.asset=+el.dataset.slice;break
      case 'prev-draft':case 'next-draft':w.asset=b.assets[b.assets.indexOf(selectedDraft(b))+(act==='prev-draft'?-1:1)].id;break
      case 'workshop-inspect':case 'workshop-preview':case 'workshop-schedule':
        w.inspect=act==='workshop-preview'?false:act==='workshop-schedule'||!w.inspect
        draw(act==='workshop-schedule'?'[name=schedule]':window.innerWidth<=999?w.inspect?'[data-panel=workshop-inspector]':'[data-panel=workshop-preview]':null)
        return
      case 'workshop-review':return reviewBundle(b,selectedDraft(b))
      case 'workshop-send':case 'workshop-save':case 'save-mdx':case 'slice-mdx':case 'review-mdx':return saveWorkshop(act)
      case 'workshop-bank':{
        const a=w.path==='edit'?selectedDraft(b):null
        if(a) s.edits[a.id]={...edited(a),when:''}
        else w[w.path].when=''
        break
      }
      case 'workshop-attach-confirm':case 'detach-media': {
        const a=selectedDraft(b)
        const media=act==='detach-media'?'':host.querySelector('[name=media]').value
        if(saveDraft(b,a,{...a.copy,media})) {draw('[data-panel=workshop-inspector]');notice(media?'Media attached':'Media detached')}
        return
      }
      default:return
    }
    draw(window.innerWidth<=760&&['draft','workshop-anchor'].includes(act)?'[data-panel=workshop-editor]':null)
  }
  function researchAction(act,el) {
    const r=s.research
    const id=Number(el.closest('[data-signal]')?.dataset.signal)||r.latest
    const signal=signalById(id)
    switch(act) {
      case 'capture':return capture()
      case 'sweep':sweep(activeTopic());draw('[data-act=sweep]');notice('Reviewed internal evidence and watched sources');return
      case 'workshop':return launchWorkshop(activeTopic())
      case 'group':case 'attach-signal':case 'promote':case 'bundle':
        if(act==='promote'||act==='attach-signal') r.selected=[id]
        r.grouping=act==='attach-signal'?'id:'+(r.topic||1):'trending_topic'
        r.group=signalById(r.selected[0]).title
        r.after=act
        s.drawer='group'
        break
      case 'apply-signal':{
        let topic
        if(r.grouping.startsWith('id:')) {
          topic=s.topics.find(t=>t.id===Number(r.grouping.slice(3)))
          topic.ids=[...new Set([...topic.ids,...r.selected])]
          topic.sweep=null
          r.topic=topic.id
        } else {
          if(!r.group.trim()) return problem('Enter a group title.')
          topic=addTopic(r.group.trim(),r.selected,r.grouping)
        }
        r.selected=[];s.drawer=null
        if(['promote','bundle'].includes(r.after)) return launchWorkshop(topic)
        draw('[aria-label="Active topic"]');notice('Updated active topic');return
      }
      case 'shortlist':case 'restore-signal':case 'dismiss':
        signal.status=act==='shortlist'?'Shortlisted':act==='dismiss'?'Dismissed':'New'
        r.selected=r.selected.filter(i=>i!==id)
        break
      case 'extract-last':case 'extract':s.pattern={title:signal.title,text:signal.text,role:signal.role,origin:'Swipe file'};s.drawer='pattern';break
      case 'queue':r.status=el.dataset.queue;r.selected=[];break
      case 'research-view':r.view=el.dataset.researchView;break
      case 'clear-stream':r.stream='';break
      case 'stream':r.stream=r.stream===el.dataset.stream?'':el.dataset.stream;r.view='0';r.status='New';r.only=false;r.selected=[];break
      case 'sync':{
        const stream=el.dataset.stream
        if(!r.synced.includes(stream)) {
          r.synced.push(stream)
          if(stream!=='Swipe File') newSignal(stream+' field notes',stream,'How should we compare the cost of completed tasks?')
        }
        draw()
        notice('Checked '+stream+' · Local sample only')
        return
      }
      case 'index-check':r.indexed.push(+el.dataset.id);break
      default:return
    }
    draw()
  }
  function vaultAction(act,el) {
    const v=s.vault,key=el.closest('[data-component-key]')?.dataset.componentKey
    const p=s.patterns.find(p=>p.key===key)
    switch(act) {
      case 'vault-shelf':v.shelf=el.dataset.vaultShelf;v.search='';v.kind='';v.filter='active';break
      case 'vault-filter':v.filter=el.dataset.vaultFilter;break
      case 'vault-kind':v.kind=el.dataset.vaultKind;break
      case 'pattern-new':s.pattern={title:'',text:'',role:'hook'};s.drawer='pattern';break
      case 'pattern-edit':s.pattern={key,title:p.title,text:p.text,role:p.role};s.drawer='pattern';break
      case 'pattern-save':return savePattern()
      case 'retire':{
        const item=el.dataset.output?getOutput(el.dataset.output):p
        item.retired=!item.retired
        if(item.retired) {
          s.ws.pins=s.ws.pins.filter(k=>k!==key)
          if(s.ws.picker===key) s.ws.picker=''
          if(s.media.slots[item.role]===item.id) delete s.media.slots[item.role]
        }
        break
      }
      case 'use-pattern':
        if(!s.ws.pins.includes(key)) s.ws.pins.push(key)
        s.ws.path='slice';s.tab='workshop'
        draw('[data-panel=workshop-recipe]');return
      default:return
    }
    draw()
  }
  function planAction(act,el) {
    const p=s.plan
    switch(act) {
      case 'mkt-mode':p.mode=el.dataset.mktMode;break
      case 'filters':p.filters=!p.filters;break
      case 'waves':p.waves=!p.waves;break
      case 'clear-filters':Object.assign(p,{status:'',platform:'',search:''});break
      case 'sort':p.dir=p.sort===el.dataset.sort?-p.dir:1;p.sort=el.dataset.sort;break
      case 'fold':p.folded=p.folded.includes(el.dataset.fold)?p.folded.filter(k=>k!==el.dataset.fold):[...p.folded,el.dataset.fold];break
      case 'calendar-span':p.month=el.dataset.calendarSpan==='month';break
      case 'today':p.day=today;break
      case 'earlier':case 'later':{
        const d=act==='earlier'?-1:1
        p.day=dayAt(p.month?p.day.slice(0,8)+'01':p.day,p.month?d===1?32:-1:d*28)
        break
      }
      case 'banked-rail':p.rail=!p.rail;break
      case 'inspect':s.inspected=+el.dataset.assetId;s.drawer='inspect';break
      case 'move':case 'unschedule':{
        const date=act==='unschedule'?'':host.querySelector('[name=move-time]').value
        if(act==='move'&&!date) return problem('Choose a date and time.')
        return movePost(currentRow(s.inspected),date)
      }
      default:return
    }
    draw()
  }
  function publishAction(act,el) {
    const p=s.publish
    switch(act) {
      case 'publishing-view':p.view=el.dataset.publishingView;break
      case 'bundle-filter':p.filter=el.dataset.bundleFilter;break
      case 'manual-metrics':s.drawer='metrics';break
      case 'sample-metrics':
        host.querySelector('[name=impressions]').value='947'
        host.querySelector('[name=comments]').value='19'
        return
      case 'stop-runs':return notice('No active runs. Sample drafts finish immediately.')
      case 'pause-automation':p.paused=true;break
      case 'stop-publishing':p.paused=true;p.closed=true;break
      case 'resume-automation':p.paused=false;break
      case 'resume-gate':p.closed=false;break
      case 'plan-wave':s.drawer='wave';break
      case 'save-wave':{
        const b=bundleById(host.querySelector('[name=wave-bundle]').value)
        const title=host.querySelector('[name=wave-title]').value.trim()
        if(!title) return problem('Name this launch wave.')
        for(const job of b.jobs) if(job.state==='approved') job.wave=title
        event(b,'Launch wave',{title})
        return openPublish(b,'schedule')
      }
      case 'reschedule-job':case 'cancel-job':
        s.jobEdit=bundles().flatMap(b=>b.jobs).find(j=>j.id===+el.dataset.job)
        s.drawer=act;break
      case 'confirm-job':{
        const job=s.jobEdit
        if(s.drawer==='reschedule-job') {
          const when=host.querySelector('[name=job-time]').value
          if(!when||when.slice(0,10)<today) return problem('Choose a future time.')
          const b=owner(job.asset),a=b.assets.find(a=>a.id===job.asset)
          if(!saveDraft(b,a,{...a.copy,when})) return
          return openPublish(b)
        }
        job.state='cancelled'
        const b=owner(job.asset)
        event(b,'Cancelled',{job:job.id})
        if(b.jobs.every(j=>j.state==='cancelled')) reopen(b)
        closeDrawer()
        return
      }
      default:return
    }
    draw()
  }
  function tab(key) {
    s.tab=key;s.review=null;s.drawer=null
    if(key==='publishing') s.publish.view='approvals'
    if(key==='workshop'&&!currentBundle()&&s.ws.path==='edit') starter()
    draw('[data-mkt-tab="'+key+'"]')
  }
  function smokeAction(act) {
    const b=activeBundle()
    switch(act) {
      case 'smoke-create': {
        const bundle=smokeBundle()
        showDraft(bundle)
        s.smoke=bundle.id
        Object.assign(s.plan,{mode:'sheet',folded:[],platform:'',status:'',search:''})
        Object.assign(s.vault,{shelf:'pattern_skill',filter:'active',kind:'',search:''})
        tab('plan');return
      }
      case 'smoke-next':{
        const next=Object.keys(tabs)[Object.keys(tabs).indexOf(s.tab)+1]
        if(next==='workshop') showDraft(b)
        if(next==='media'&&b.recording) openRecording(b.recording)
        if(next==='vault') s.vault.shelf='pattern_skill'
        tab(next)
        return
      }
      case 'smoke-exit':return openPublish(null)
      case 'smoke-inspect':return openPublish(currentBundle())
      case 'smoke-review':return reviewBundle(b,b.assets.find(a=>a.platform==='linkedin_personal')||b.assets[0])
      case 'smoke-drain':return drain(b)
      case 'smoke-purge':return purge(b)
    }
  }
  function clicked(e) {
    const el=e.target.closest('button,[data-mkt-inspect]')
    if(!el||el.disabled||el.type==='submit') return
    const act=el.dataset.act||(el.dataset.mktInspect?'inspect':'')
    if(!act) return
    if(!s.drawer) returnTo=selector(el)
    if(act.startsWith('smoke-')) return smokeAction(act)
    if(act.startsWith('media-')||['open-output','slot','cut-role','composition','recording-workshop'].includes(act)) return mediaAction(act,el,e)
    switch(act) {
      case 'tab':return tab(el.dataset.mktTab)
      case 'close-mkt-drawer':return closeDrawer()
      case 'manual-metrics':case 'sample-metrics':case 'plan-wave':case 'save-wave':return publishAction(act,el)
      case 'inspect-bundle':return openPublish(bundleById(el.dataset.id))
      case 'open-review-drawer':{
        const b=owner(el.dataset.assetId)
        return reviewBundle(b,b.assets.find(a=>a.id===+el.dataset.assetId))
      }
      case 'new-asset':s.ws.path='write';tab('workshop');return
      case 'quick-post':s.ws.path='quick';s.ws.inspect=false;tab('workshop');return
      case 'new-drafts':starter();s.ws.path='edit';tab('workshop');return
      case 'open-bundle':{
        const b=owner(el.dataset.id)
        showDraft(b,b.assets.find(a=>a.id===+el.dataset.id&&a.id!==b.id))
        draw('[data-panel=mkt-workshop]');return
      }
      case 'open-vault':s.vault.shelf='pattern_skill';tab('vault');return
      case 'open-media':tab('media');return
      case 'jump-media':openRecording(el.dataset.recording);tab('media');return
      case 'map':s.drawer=null;cc.go('operations',cc.selected,'map');return
      case 'pattern-save':return savePattern()
    }
    if(s.drawer==='review') return reviewAction(act,el)
    if(s.drawer==='inspect') return planAction(act,el)
    if(s.tab==='research') return researchAction(act,el)
    if(s.tab==='workshop') return workshopAction(act,el)
    if(s.tab==='media') return mediaAction(act,el,e)
    if(s.tab==='publishing') return publishAction(act,el)
    if(s.tab==='vault') return vaultAction(act,el)
    if(s.tab==='plan') return planAction(act,el)
  }
  function updateCopy(el) {
    const w=s.ws,review=s.drawer==='review',name=el.name
    const b=review?bundleById(s.review.id):w.path==='edit'?currentBundle():null
    if(!b&&!review&&w.path==='write') {
      if(name==='slug') w.slug=el.value
      else if(name) {
        patchCopy(null,w.write,name,el.value)
        if(name==='title') host.querySelector('[name=slug]').placeholder=slug(el.value)
        if(name==='schedule') host.querySelector('[data-act=workshop-bank]').disabled=!el.value
      }
      return
    }
    const a=review?b.assets.find(a=>a.id===s.review.asset):b?selectedDraft(b):quickDraft()
    if(!name||a.already||b?.drained) return
    if(name==='notes') {s.review.notes=el.value;return}
    if(name==='media') {host.querySelector('[data-act=workshop-attach-confirm]').disabled=!el.value;return}
    const copy={...edited(a)}
    patchCopy(a,copy,name,el.value)
    if(b) {
      if(JSON.stringify(copy)===JSON.stringify(a.copy)) delete s.edits[a.id]
      else s.edits[a.id]=copy
    } else w.quick=copy
    const scope=el.closest('[data-panel=mkt-quick-edit]')||el.closest('[data-panel=workshop-editor]')
    if(name==='cta_placement') {draw(review?'[data-panel=mkt-quick-edit] select[name=cta_placement]':'select[name=cta_placement]');return}
    if(name==='cta') scope.querySelector(review?'[name=first_comment]':'[name=cta_comment_text]').value=copy.comment
    if(review) {
      const dirty=!!s.edits[a.id]
      scope.querySelector('[data-act=gate2-save]').disabled=!dirty||!copy.meat.trim()||!copy.hook.trim()
      scope.querySelector('[data-act=gate2-discard]').disabled=!dirty
      const status=scope.querySelector('[data-review-status]')
      status.removeAttribute('data-gate2-receipt')
      status.querySelector('strong').textContent=dirty?'Unsaved changes':'Saved version'
      host.querySelector('[data-panel=mkt-gate2-card]').outerHTML=gateCard(b)
      host.querySelector('[data-panel=mkt-inline-diff]').outerHTML=diffView(b,a)
      for(const btn of host.querySelectorAll('[data-act=gate1-clear],[data-act=gate1-reject]')) btn.disabled=!!dirtyBundle(b)
      return
    }
    const right=scope.querySelector('.ws-right')
    if(!w.inspect) right.innerHTML=preview(a,copy)
    if(name==='schedule') {
      scope.querySelector('[data-act=workshop-bank]').disabled=!copy.when
      scope.querySelector('[data-act=workshop-schedule]').textContent=copy.when?'Reschedule':'Schedule'
      scope.querySelector('[data-when-help]').textContent=copy.when?'Publishing still requires Gate 2 approval.':'Banked without a posting date.'
    }
    const dirty=!!s.edits[a.id]
    const attach=scope.querySelector('[name=media]')
    if(attach) {
      attach.disabled=dirty
      if(dirty) scope.querySelector('[data-act=workshop-attach-confirm]').disabled=true
    }
    scope.querySelector('[data-draft-status]').textContent=editorStatus(b,a)
    const row=host.querySelector('[data-slice="'+a.id+'"] span')
    if(row) row.textContent=(dirty?'• ':'')+a.copy.hook
  }
  function workshopField(el) {
    const w=s.ws,d=w.sources[w.origin],v=el.value
    switch(el.name) {
      case 'saved-source':if(v) showDraft(bundleById(v)); break
      case 'pattern':w.picker=v;host.querySelector('[data-act=workshop-add-pattern]').disabled=!v;return
      case 'recipe':w.recipe=v;w.variants=v==='video_full'?5:v==='blog_report'?3:1;w.mode=v==='launch_wave'?'launch':'nurture';break
      case 'variants':w.variants=+v;break
      case 'source':if(v) {w.bundle=+v;w.origin='existing'} else w.bundle=0;break
      case 'recording':Object.assign(d,{title:getSource(v).name,recording:v,text:getSource(v).text});break
      case 'source-title':d.title=v;return
      case 'brief':d.text=v;return
      case 'url':d.url=v;return
      case 'already_published':d.published=el.checked;return
      case 'editorial_brief':w.editorial=v;return
      case 'generate_patterns':w.generate=el.checked;return
      case 'platform_slug': {
        const original=quickDraft()
        const previousLink=tracked(original.platform,original.key)
        w.quickPlatform=v
        const next=quickDraft()
        w.quick.comment=w.quick.comment.replace(previousLink,tracked(next.platform,next.key))
        setPlacement(next,w.quick,placementFor(v))
        break
      }
      default:
        if(w.path==='slice'&&['mode','pillar'].includes(el.name)) w[el.name]=v
        else return updateCopy(el)
        return
    }
    draw()
  }
  function field(e) {
    const el=e.target,k=el.name,v=el.value,r=s.research,m=s.media
    const change=el.matches('select,input[type=file],input[type=checkbox],input[type=date]')
    if((e.type==='change')!==change) return
    if(el.type==='file') {void uploadFile(el.files?.[0],el.dataset.act==='workshop-upload');return}
    if(s.drawer==='review') return updateCopy(el)
    if(s.drawer==='pattern') {s.pattern[{'pattern-role':'role','pattern-title':'title','pattern-body':'text'}[k]]=v;return}
    if(s.drawer==='group') {
      if(k==='grouping') {r.grouping=v;draw()}
      if(k==='group-title') r.group=v
      return
    }
    if(s.drawer) return
    if(s.tab==='workshop') return workshopField(el)
    switch(k) {
      case 'plan-search':s.plan.search=v;break
      case 'plan-status':s.plan.status=v;break
      case 'plan-platform':s.plan.platform=v;break
      case 'calendar-day':if(v&&el.validity.valid) s.plan.day=v;break
      case 'job-bundle':s.smoke=+v||null;s.publish.wave='';break
      case 'job-platform':s.publish.channel=v;break
      case 'job-wave':s.publish.wave=v;break
      case 'capture':r.input=v;host.querySelector('[data-act=capture]').disabled=!v.trim();return
      case 'capture-pillar':r.pillar=v;return
      case 'capture-role':r.role=v;return
      case 'breaking':r.breaking=el.checked;return
      case 'topic':r.topic=+v;r.selected=[];if(!v) r.only=false;break
      case 'topic-only':r.only=el.checked;r.selected=[];break
      case 'signal-filter':r.filter=v;r.selected=[];break
      case 'timing':r.timing=v;r.selected=[];break
      case 'signal':r.selected=el.checked?[...r.selected,+v]:r.selected.filter(i=>i!==+v);break
      case 'vault-search':s.vault.search=v;break
      case 'media-role':m.role=v;return
      case 'cut':m.output=v;break
      case 'approve-clip':m.checked=el.checked?[...m.checked,+v]:m.checked.filter(i=>i!==+v);break
      case 'local-transcript':currentSource().text=v;return
      case 'trim-start':case 'trim-end': {
        if(k==='trim-start') m.start=Math.min(+v,m.end-.01)
        else m.end=Math.max(+v,m.start+.01)
        const which=k.slice(5)
        el.value=m[which]
        host.querySelector('[data-time="'+which+'"]').textContent=(which==='start'?'In':'Out')+' · '+m[which].toFixed(2)+'s'
        host.querySelector('[data-duration]').textContent=(m.end-m.start).toFixed(2)+'s'
        const words=wordsFor(currentSource())
        for(const btn of host.querySelectorAll('[data-word]')) {
          const w=words[+btn.dataset.word]
          btn.setAttribute('aria-pressed',String(w&&w.start>=m.start&&w.end<=m.end))
        }
        return
      }
      case 'tag':case 'calloutStat':case 'quote':case 'attribution':
        m.brand[k]=v;m.rendered=null
        host.querySelector('.mk-brand').outerHTML=brandPreview()
        return
      default:return
    }
    draw()
  }

  function drawer() {
    if(!s.drawer) return ''
    const job=s.jobEdit
    let title,body
    switch(s.drawer) {
      case 'review':title='Review · '+bundleById(s.review.id).key;body=reviewPanel();break
      case 'group':title='Activate topic / pillar';body=groupForm();break
      case 'pattern':title=s.pattern.key?'Edit pattern':'New pattern';body=newPatternForm();break
      case 'metrics':title='Record metrics for X Article';body=manualForm();break
      case 'inspect':title='Operating Map Inspector';body=planInspector();break
      case 'wave':{
        title='Plan launch wave'
        const available=bundles().filter(b=>b.jobs.some(j=>j.state==='approved'))
        body=available.length?
          label('Bundle',select('wave-bundle',idOptions(available,b=>b.assets[0].copy.hook),available[0].id,'Bundle'))+
          label('Wave name',input('wave-title','Launch · '+today,' maxlength="120"'))+empty('Group the approved jobs while keeping each posting time.')+primary('save-wave','Plan launch wave'):
          empty('Approve a bundle to plan a launch wave.')+button('new-drafts','Open test Workshop')
        break
      }
      case 'reschedule-job':case 'cancel-job':{
        const reschedule=s.drawer==='reschedule-job'
        title=(reschedule?'Reschedule':'Cancel')+' job #'+job.id
        body=(reschedule?label('Publish · PT',input('job-time',job.when,' type="datetime-local" min="'+today+'T00:00"'))+empty('A new date requires Gate 2 approval.'):empty('Cancel this simulated job?'))+
          primary('confirm-job',reschedule?'Reschedule':'Cancel job')
        break
      }
    }
    return `<dialog class="mk-drawer" data-panel="mkt-drawer" data-kind="${s.drawer}" aria-labelledby="mk-drawer-title">
      <header><h3 id="mk-drawer-title">${esc(title)}</h3>${button('close-mkt-drawer','Close (Esc)')}</header>
      <div class="mk-stack">${body}</div><div class="mk-notice" role="status" hidden></div>
    </dialog>`
  }
  function closeDrawer() {
    s.drawer=null;s.review=null
    draw(returnTo||'[data-panel=mkt-header]')
  }
  function notice(message,warn=false) {
    if(!host?.isConnected) return
    const box=host.querySelector(s.drawer?'dialog .mk-notice':':scope > .mk-notice')
    if(!box) return
    box.textContent=message;box.hidden=false
    box.dataset.alert=String(warn)
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>{box.hidden=true},warn?6500:3500)
  }
  function problem(message) {notice(message,true);return false}
  function selector(el) {
    if(!el||!host?.contains(el)) return ''
    const attrs=Array.from(el.attributes).filter(a=>a.name==='name'||a.name.startsWith('data-')&&!['data-locked','data-status'].includes(a.name))
      .filter(a=>/^[a-zA-Z0-9_:. -]*$/.test(a.value)).map(a=>'['+a.name+'="'+a.value+'"]').join('')
    const row=el.closest('[data-signal],[data-component-key]')
    const scope=el.closest('dialog')?'dialog ':''
    return attrs?scope+(row?'['+(row.dataset.signal?'data-signal="'+row.dataset.signal:'data-component-key="'+row.dataset.componentKey)+'"] ':'')+el.tagName+attrs+(el.type==='checkbox'?'[value="'+el.value+'"]':''):''
  }
  function focus(query,keep=false) {
    if(!query) return
    const target=host.querySelector(query)
    if(!target) return
    if(!target.matches('button,input,select,textarea,summary,[tabindex]')) target.tabIndex=-1
    target.focus({preventScroll:true})
    if(!keep) target.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }
  function draw(target='') {
    const active=document.activeElement
    const previous=selector(active)
    const start=active?.selectionStart,end=active?.selectionEnd
    const oldDialog=host.querySelector('dialog')
    const priorKind=oldDialog?.dataset.kind
    const scroll=['.ws-list','.ws-right','.ws-editor-fields','.mkt-tree','dialog','.mk-sheet','.ms-stage','.ms-inspect'].map(key=>{
      const old=host.querySelector(key)
      return [key,old?.scrollLeft||0,old?.scrollTop||0]
    })
    for(const player of host.querySelectorAll('video')) if(!player.paused) player.pause()
    if(oldDialog?.open&&oldDialog.close) oldDialog.close()
    host.dataset.activeTab=s.tab
    const body={plan:planner,research,workshop,media:mediaStudio,vault,publishing}[s.tab]()
    host.innerHTML=header()+smokeBanner()+body+drawer()+'<div class="mk-notice" role="status" hidden></div>'
    const dialog=host.querySelector('dialog')
    if(dialog) {
      dialog.oncancel=e=>{e.preventDefault();closeDrawer()}
      if(dialog.showModal) dialog.showModal()
      else dialog.open=true
      dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left) closeDrawer()}
    }
    for(const [key,x,y] of scroll) {
      const el=host.querySelector(key)
      if(el&&!(key==='dialog'&&priorKind!==s.drawer)) {el.scrollLeft=x;el.scrollTop=y}
    }
    for(const player of host.querySelectorAll('[data-timeline][controls]')) {
      player.onplay=()=>{
        if(player.autoplayRange) {player.autoplayRange=false;return}
        const record=getOutput(player.dataset.timeline)
        if(!player.sequence||player.currentTime>=record.parts.at(-1).end-.01) playRanges(player,record.parts)
        else {
          const i=record.parts.findIndex(p=>player.currentTime>=p.start&&player.currentTime<p.end)
          const parts=i<0?record.parts:[{...record.parts[i],start:player.currentTime},...record.parts.slice(i+1)]
          playRanges(player,parts)
        }
      }
    }
    if(target) focus(target)
    else if(dialog&&priorKind!==s.drawer) focus('dialog [data-act=close-mkt-drawer]')
    else if(previous) {
      focus(previous,true)
      const current=document.activeElement
      if(start!=null&&current?.setSelectionRange&&current.selectionStart!=null) current.setSelectionRange(start,end)
    }
  }
  const dropPoint = e => e.target.closest('[data-date][data-locked=false],.ms-drop')
  cc.views.marketing=root=>{
    const page=document.createElement('section')
    page.className='cc-marketing mkt-page'
    page.dataset.workspaceView='marketing'
    root.replaceChildren(page)
    host=page
    page.onclick=clicked
    page.oninput=field;page.onchange=field
    page.onsubmit=e=>{e.preventDefault();if(e.target.matches('[data-panel=manual-metrics]')) saveMetrics(e.target)}
    page.onkeydown=e=>{
      if(e.key==='Escape'&&s.drawer) {
        e.preventDefault()
        if(s.review?.confirm) {s.review.confirm=null;draw()}
        else closeDrawer()
      } else if(e.key==='Enter'&&e.target.name==='capture') {e.preventDefault();capture()}
    }
    page.ondragstart=e=>{
      const item=e.target.closest('[data-asset-id][draggable=true]')
      if(item) {dragId=+item.dataset.assetId;e.dataTransfer?.setData('text/plain',String(dragId))}
    }
    page.ondragover=e=>{
      const dest=dropPoint(e)
      if(!dest||(!dragId&&!dest.matches('.ms-drop'))) return
      e.preventDefault()
      dest.dataset.drop='active'
    }
    page.ondragleave=e=>{const dest=dropPoint(e);if(dest&&!dest.contains(e.relatedTarget)) delete dest.dataset.drop}
    page.ondragend=()=>{dragId=null}
    page.ondrop=e=>{
      e.preventDefault()
      const dest=dropPoint(e)
      if(!dest) return
      delete dest.dataset.drop
      if(dest.matches('.ms-drop')) return void uploadFile(e.dataTransfer?.files?.[0],false)
      const row=currentRow(dragId)
      dragId=null
      if(row) movePost(row,dest.dataset.date+(row.when.slice(10)||'T09:00'))
    }
    draw()
  }
  cc.resetMarketing=()=>{
    for(const source of s.media.sources) if(source.url.startsWith('blob:')) URL.revokeObjectURL(source.url)
    s=initial();returnTo='';dragId=null
  }
  cc.openMarketing=(view='plan',assetId)=>{
    s.drawer=null;s.review=null
    const b=owner(assetId)
    if(view==='slice') {
      s.tab='workshop'
      Object.assign(s.ws,{path:'slice',origin:'recording',inspect:false})
    } else if(view==='workshop'||view==='review') {
      const bundle=b||starter()
      const a=bundle.assets.find(a=>a.id===Number(assetId))
      showDraft(bundle,a)
      if(view==='review') {
        s.drawer='review'
        s.review={id:bundle.id,asset:(a||bundle.assets[0]).id,seen:bundleVersion(bundle),diff:'diff',saved:0,notes:''}
      }
    } else s.tab=Object.hasOwn(tabs,view)?view:'plan'
    cc.go('marketing')
  }
  cc.marketingTasks=()=>s.tasks.flatMap(task=>{
    const b=bundleById(task.bundleId)
    if(!b) return []
    const done=task.step==='gate1'?b.clearance==='cleared':b.sent||b.assets.find(a=>a.id===task.assetId).versions.length>1
    return [{...task,status:done?'Done':'Open'}]
  })
  cc.seedTopic=({title,source,text})=>{
    const key=JSON.stringify([title,source,text])
    let topic=s.topics.find(t=>t.handoff===key)
    if(!topic) {
      const item=newSignal(String(title),String(source),String(text))
      topic=addTopic(item.title,[item.id])
      topic.handoff=key
    }
    s.smoke=null
    Object.assign(s.research,{view:'0',topic:topic.id,only:true,filter:'',stream:'',timing:'',selected:[],status:signalById(topic.ids[0]).status})
    cc.openMarketing('research')
    return topic.id
  }
})()
