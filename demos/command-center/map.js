(() => {
  'use strict'
  const cc = window.cc
  const escape = cc.esc
  const zones = [
    ['X', 'outbound_sourcing', 'Outbound & Sourcing'],
    ['Y', 'content_inbound', 'Content & Inbound'],
    ['W', 'pipeline_closing', 'Pipeline Nurture & Closing'],
    ['Z', 'platform_control', 'Platform & Control']
  ]
  const catalog = [
    {
      id: "x_outbound_email", zone: "X", short: "Email",
      title: "Outbound Email Autopilot", state: "operational", rank: 8,
      about: "Prepare the weekday queue, check the domain, release approved email and reconcile replies and bounces. A reply stops the next follow-up.",
      links: ["outbound", "crm", "analytics"],
      required: "outbound_monitor outbound_prep outbound_send outbound_stage1 outbound_stage2 outbound_stage3",
      advisory: "lifecycle_closeout",
      checks: [
        ["x_outbound_email:baseline_formal", "formal_check", "Check Outbound Autopilot and channel writes", "Replay the send sequence. A retry must leave one delivery record per approved message.", "passed"],
      ]
    },
    {
      id: "x_outbound_linkedin", zone: "X", short: "LinkedIn",
      title: "Outbound LinkedIn Channel", state: "not_built", rank: 5,
      about: "Prepare connection requests and direct messages for a person to send. Match the replies to the same accounts as email.",
      links: ["outbound", "crm"],
      project: ["Reconcile the LinkedIn queue", "Prepare the daily list", "Match sent messages", "Check duplicate sends"],
      checks: [
        ["x_outbound_linkedin:queue_reconcile", "cli_probe", "Reconcile the LinkedIn queue", "Compare queued and recorded messages. Investigate every unexplained increase in unmatched messages."],
        ["x_outbound_linkedin:tracked_touches_7d", "automated_query", "Track at least 25 LinkedIn touches in seven days", "Count recorded outreach to people on LinkedIn in the selected week."],
        ["x_outbound_linkedin:safe_daily_send_loop", "behavioral_assertion", "Run the daily list without duplicates", "A person sends each message once. The result must preserve the assigned owner."],
      ]
    },
    {
      id: "x_outbound_x", zone: "X", short: "X",
      title: "Outbound X (Twitter) Channel", state: "not_built", rank: 6,
      about: "Find relevant posts and direct messages on X. Match manual outreach to the reply and the account.",
      links: ["signals", "outbound"],
      project: ["Connect X to the outbound queue", "Evaluate post relevance", "Import outreach", "Match replies"],
      checks: [
        ["x_outbound_x:post_relevance_eval", "cli_probe", "Certify the PostRelevance model", "Run the labeled examples and verify that the model passes its release checks."],
        ["x_outbound_x:tracked_touches_7d", "automated_query", "Reconcile at least 25 X touches in seven days", "Compare the recorded messages on X with the outbound queue for this week."],
        ["x_outbound_x:signal_to_reply_precision", "behavioral_assertion", "Find relevant conversations", "Inspect the proposed outreach. Unrelated replies in the same thread must stay out."],
      ]
    },
    {
      id: "x_outbound_phone", zone: "X", short: "Phone & partners",
      title: "Outbound Phone & Affiliate (Boardy)", state: "not_built", rank: 7,
      about: "Match outbound calls to accounts and credit Boardy referrals. Compare acquisition cost with lifetime gross profit in the weekly review.",
      links: ["outbound", "crm", "wbr"],
      project: ["Connect phone and referral attribution", "Match outbound calls and report referral outcomes"],
      checks: [
        ["x_outbound_phone:call_ingest_e2e", "cli_probe", "Reconcile an outbound phone call", "Follow a call from the recording through its summary to the account timeline."],
        ["x_outbound_phone:boardy_wbr_live", "live_telemetry", "Include Boardy in the WBR", "Check that the report shows customer acquisition cost and lifetime gross profit by referral source."],
        ["x_outbound_phone:logged_calls_10", "automated_query", "Reconcile at least 10 calls", "Count distinct outbound calls matched to their original records."],
      ]
    },
    {
      id: "x_signals_workspace", zone: "X", short: "Signals",
      title: "Signals", state: "queued", rank: 13,
      about: "Watch public repositories, companies and trends. Review evidence once, send it to Outbound or Marketing, and trace each result back to its source.",
      links: ["signals", "outbound", "marketing"],
      project: ["Route public signals", "Manage sources", "Group evidence for Morning Review", "Route approved leads", "Pass research to Marketing", "Trace outcomes"],
      advisory: "content_research",
      checks: [
        ["x_signals_workspace:sources", "behavioral_assertion", "Manage sources and their history", "Pause collection and enrollment from one watch. Earlier evidence should remain available after resuming."],
        ["x_signals_workspace:review", "behavioral_assertion", "Review grouped evidence once", "Route, dismiss or defer items in Morning Review. Check counts after undo and refresh."],
        ["x_signals_workspace:outbound", "behavioral_assertion", "Route an eligible person to Outbound", "Match the account or explain what is missing. Enroll each approved person once and leave social messages for a human to send."],
        ["x_signals_workspace:marketing", "behavioral_assertion", "Send one attributed handoff to Marketing", "Only Marketing or Both should create work in Research & Signals. Preserve the CRM history."],
        ["x_signals_workspace:performance", "behavioral_assertion", "Trace results to evidence", "Check qualifications, replies, posts and engagement by source. Replaying a handoff must give no duplicate credit."],
        ["x_signal_tracking:engager_rows_24h", "behavioral_assertion", "Record a new repository interaction within 24 hours", "Keep the repository, event type and time. Importing the same interaction twice should leave one row."],
        ["x_signal_tracking:company_candidate_cites_signal", "behavioral_assertion", "Cite the signal on each company candidate", "Resolve an employer, open the proposed account and check the original signal before qualifying it."],
        ["x_signal_tracking:icp_launch_to_content_and_timeline", "behavioral_assertion", "Show a launch in research and the account history", "A watched company’s launch, release or post should appear in both places within 24 hours."],
        ["x_signal_tracking:queue_shows_signal", "behavioral_assertion", "Explain why an account entered the daily queue", "Open the signal that led to each proposed outreach."],
        ["x_signal_tracking:signal_source_tag", "behavioral_assertion", "Tag the source on new CRM records", "Filter people and companies by the signal type and watched source."],
        ["x_signal_tracking:signal_campaign_manual_social_queue", "behavioral_assertion", "Route approved contacts into the manual social queue", "Check the campaign, recipient, channel and reason before any message is sent."],
      ]
    },
    {
      id: "y_content_engine", zone: "Y", short: "Content",
      title: "Content Infrastructure & Distribution", state: "queued", rank: 2,
      about: "Turn research into a series of drafts. Prepare media, review each post and schedule distribution. Bring the results into the next weekly plan.",
      links: ["marketing", "signals", "wbr"],
      project: ["Connect research to publishing", "Select a topic", "Prepare media", "Review drafts", "Test the publish queue", "Trace performance"],
      required: "content_feedback_loop content_media_inbox content_publish_drain content_research",
      advisory: "content_gsc_check content_llm_slice content_media_worker content_metrics_poll content_pr_watch content_research_sweep content_sling content_task_projection content_url_ingest content_workshop_synth",
      checks: [
        ["y_content_engine:research_to_workshop_ops", "behavioral_assertion", "Carry research into Workshop", "Develop a source into a topic, draft an attributed series and check the resulting daily tasks."],
        ["y_content_engine:media_studio_async_chop", "behavioral_assertion", "Prepare clips in Media Studio", "Transcribe a recording, inspect suggested cuts and save the reviewed clips without blocking the rest of the app."],
        ["y_content_engine:single_gate2_inline_publish", "behavioral_assertion", "Approve eligible posts at Gate 2", "Edit a draft and repeat quality checks. Queue the approved version once and exclude posts already published."],
        ["y_content_engine:smoke_test_e2e_isolation", "behavioral_assertion", "Run a complete publishing rehearsal", "Send test posts to the mock destination. Clean up the test without affecting real reporting."],
        ["y_content_engine:full_medallion_all_telemetry", "live_telemetry", "Trace the record through every reporting layer", "Follow metrics, clicks, model runs, media checks, publish attempts and signals through Bronze, Silver, Gold and the reporting marts."],
        ["y_content_engine:workshop_llm_e2e_flow", "behavioral_assertion", "Draft for several formats from one brief", "Choose a source, generate variations in Workshop, schedule the platforms and inspect the approval handoff."],
        ["y_content_engine:operating_map_birdseye_view", "behavioral_assertion", "Keep Plan & Schedule in sync", "Edit the Creative Testing Sheet, move a future item on the calendar and check the same item in the inspector."],
      ]
    },
    {
      id: "y_website_inbound", zone: "Y", short: "Website",
      title: "Website Analytics & Inbound Form Capture", state: "not_built", rank: 4,
      about: "Measure visits and form submissions. Route a verified inquiry into the CRM with a priority-one reply task. Anonymous visits stay anonymous.",
      links: ["analytics", "crm", "tasks"],
      project: ["Connect the website to the CRM", "Record page views", "Record offer clicks", "Count form views", "Match submissions", "Route verified inquiries"],
      checks: [
        ["y_website_inbound:web_event_rows", "automated_query", "Record non-test web events", "Check for a real visit in the website event log."],
        ["y_website_inbound:wbr_metrics_live", "live_telemetry", "Report page views and conversion", "Confirm both website measures have a data source in the weekly report."],
        ["y_website_inbound:form_to_p1_task", "cli_probe", "Create an inbound account and P1 task within five minutes", "Follow a submitted form to the incoming account and the person responsible for answering."],
      ]
    },
    {
      id: "w_pipeline_closing", zone: "W", short: "Sales pipeline",
      title: "Pipeline Nurture & Deal Closing Engine", state: "building", rank: 1,
      about: "Schedule follow-ups, prepare discovery calls and move evaluations toward a decision. Preserve the earlier conversation when a buyer comes back.",
      links: ["tasks", "crm", "analytics"],
      project: ["Schedule and reconcile follow-ups", "Apply the follow-up schedule", "Protect earlier accounts", "Reconcile completed tasks", "Review priority-one reminders"],
      required: "call_ingest daily_tasks daily_tasks_reconcile daily_tasks_schedule nurture_handoff",
      checks: [
        ["w_pipeline_closing:engaged_ladder_behavior", "behavioral_assertion", "Follow up on days 2, 6 and 10", "Move unanswered leads to stalled on day 14. A new reply should create a P1 task with the original context."],
        ["w_pipeline_closing:zero_pre_epoch_stalls", "cli_probe", "Protect accounts from before the rule took effect", "Preview daily tasks and confirm that no earlier lead would stall automatically."],
        ["w_pipeline_closing:reconcile_3_clean", "live_telemetry", "Complete three clean reconciliations", "Inspect the latest three scheduled runs. All three must have succeeded."],
        ["w_pipeline_closing:closing_scope_and_precision", "automated_query", "Keep incorrect P1 reminders below 5%", "Close the remaining follow-up work and check the share of priority-one tasks that did not need action."],
      ]
    },
    {
      id: "w_trial_onboarding", zone: "W", short: "Trials",
      title: "Qualified Trial Provisioning & Activation", state: "queued", rank: 3,
      about: "Give a qualified buyer trial credits, record when the credits arrive and track first use and completion. An offer alone does not start a trial.",
      links: ["crm", "tasks", "analytics"],
      project: ["Trace trial activation", "Record confirmed delivery", "Measure time to credits", "Track use and completion"],
      checks: [
        ["w_trial_onboarding:frictionless_flow", "behavioral_assertion", "Provision a qualified trial end to end", "Confirm the recipient can use the issued credits on the agreed workload."],
        ["w_trial_onboarding:qtc_sla", "automated_query", "Issue two consecutive trials within five minutes each", "Compare the qualification time with the confirmed credit delivery time for both trials."],
        ["w_trial_onboarding:wbr_metrics_live", "live_telemetry", "Report trial activation and completion", "Check that both measures use confirmed credit grants as their starting point."],
      ]
    },
    {
      id: "w_voc_objections", zone: "W", short: "Voice of customer",
      title: "Voice of the Customer & Sales Blockers", state: "operational", rank: 9,
      about: "Collect observations from calls, group the reasons buyers hesitate and bring examples back to Marketing and the weekly review. People can do this work without a scheduled job.",
      links: ["marketing", "wbr", "crm"],
      checks: [
        ["w_voc_objections:baseline_voc", "cli_probe", "Verify Voice of the Customer coverage", "Trace the weekly observations, blocker themes and chosen quotes back to their original calls.", "passed"],
      ]
    },
    {
      id: "z_crm_pipeline_ops", zone: "Z", short: "CRM & sync",
      title: "CRM Pipeline, Review Queue & Sync", state: "operational", rank: 10,
      about: "Bring messages and account changes into the CRM. Review uncertain matches, repair failed imports and route new requests to the right owner.",
      links: ["crm", "tasks", "signals"],
      required: "remediate_failed review_triage",
      advisory: "intake_route",
      checks: [
        ["z_crm_pipeline_ops:baseline_pipeline", "formal_check", "Verify CRM ingestion and review", "Replay the seven processing stages and confirm each accepted change reaches the account once.", "passed"],
      ]
    },
    {
      id: "z_analytics_wbr", zone: "Z", short: "Analytics",
      title: "Analytics Medallion, WBR & Billing Telemetry", state: "operational", rank: 11,
      about: "Turn raw events into weekly measures. Reconcile activity, billing and capacity, then freeze the report so later work leaves earlier weeks intact.",
      links: ["analytics", "wbr", "workload"],
      project: ["Trace a measure across views", "Open the source record", "Follow a customer observation", "Reconcile activity", "Link work to its checks", "Validate new handoffs"],
      required: "capacity_materialize experiment_maturation_sweep learning_staleness_audit telemetry_sync wbr_export",
      checks: [
        ["z_analytics_wbr:baseline_analytics", "cli_probe", "Verify the weekly report", "Check the charts, funnel, plan and constraint against the underlying records.", "passed"],
        ["z_analytics_wbr:factory_inspect", "behavioral_assertion", "Inspect the same record in each view", "Compare evidence and allowed actions. Back should restore the earlier selection, filters and keyboard focus.", "unmet", false],
        ["z_analytics_wbr:factory_trace", "behavioral_assertion", "Follow a customer observation to its outcome", "Trace one brief through two posts to a website or CRM result and identify where evidence ends.", "unmet", false],
        ["z_analytics_wbr:factory_motion", "behavioral_assertion", "Show each committed event once", "Check the relevant path and daily total after the brief activity indicator clears.", "unmet", false],
        ["z_analytics_wbr:factory_planning", "behavioral_assertion", "Separate Build from Run", "Trace criteria to projects and keep daily duties separate. Check that both views reflect a change.", "unmet", false],
        ["z_analytics_wbr:factory_enforce", "behavioral_assertion", "Validate a new handoff", "Check the owner, record, evidence, movement and test for each step before release.", "unmet", false],
      ]
    },
    {
      id: "z_agent_infra_ci", zone: "Z", short: "Agents & CI",
      title: "Agent Capacity, Local CI & Verification", state: "operational", rank: 12,
      about: "Check the local build queue and its mirrors, monitor agent capacity and maintain the tests that verify each workflow.",
      links: ["workload", "jobs"],
      required: "local_ci_watch merge_train quota_poll",
      advisory: "e2e_hosted_replay morning_alerts morning_updates ops_recovery verify_maintain",
      checks: [
        ["z_agent_infra_ci:baseline_ci", "cli_probe", "Verify local CI and agent capacity", "Check that the build runner reports its status and each agent has current capacity information.", "passed"],
      ]
    },
  ]
  const automations = {
    calendar_availability_sync: ["Future 7-Day Google Calendar Busy-Window Sync", "on_demand"],
    call_ingest: ["OBS Call Recording Ingest & Summary", "systemd_timer"],
    capacity_materialize: ["Weekly Team Capacity Materialization", "systemd_timer"],
    content_feedback_loop: ["Weekly Content Component Scoring & Fatigue Feedback Loop", "systemd_timer"],
    content_gsc_check: ["Daily GSC Post-Publish URL Inspection", "systemd_timer"],
    content_llm_slice: ["Async Content LLM 1-to-N Slicing Engine", "on_demand"],
    content_media_inbox: ["Content Media Inbox Watcher & Scanner", "systemd_timer"],
    content_media_worker: ["Async Content Media Worker (Whisper / FFmpeg / Remotion / Clip-Finder)", "on_demand"],
    content_metrics_poll: ["Daily Content Performance Telemetry Poll", "systemd_timer"],
    content_pr_watch: ["Owned Web MDX PR Merge & Live Watcher", "systemd_timer"],
    content_publish_drain: ["Content Publish Outbox Drain", "systemd_timer"],
    content_research: ["Content Engine 4-Stream Research Sync", "systemd_timer"],
    content_research_sweep: ["Async Content 2-Stage Research Sweep", "on_demand"],
    content_sling: ["Content Sling 8-Stage Production DAG", "on_demand"],
    content_task_projection: ["Content task projection", "on_demand"],
    content_url_ingest: ["Async SSRF-Guarded Source URL Ingest", "on_demand"],
    content_workshop_synth: ["Async Content Workshop Series Synthesis", "on_demand"],
    daily_tasks: ["Daily Lead Follow-Up Task Generation", "systemd_timer"],
    daily_tasks_reconcile: ["Scheduled Daily Follow-Up Task Reconciliation", "systemd_timer"],
    daily_tasks_schedule: ["Daily Calendar-Aware Task Pre-Scheduler", "systemd_timer"],
    e2e_hosted_replay: ["Scheduled Hosted Replay Regression", "systemd_timer"],
    experiment_maturation_sweep: ["Check experiment maturity", "systemd_timer"],
    gha_runner_watch: ["Self-Hosted GitHub Actions Runner Watchdog (Retired)", "on_demand", "retired"],
    intake_route: ["Scheduled Intake Queue Routing", "systemd_timer"],
    learning_staleness_audit: ["Audit learning staleness", "systemd_timer"],
    lifecycle_closeout: ["30-Day Sales-Cycle Closeout", "systemd_timer"],
    local_ci_watch: ["Native Local CI & Mirror Watchdog", "systemd_timer"],
    merge_train: ["Speculative Merge Train Drainer", "systemd_timer"],
    morning_alerts: ["Morning System Alerts", "systemd_timer"],
    morning_updates: ["Morning Updates", "systemd_timer"],
    nurture_handoff: ["Daily Layer-2 Nurture Handoff", "systemd_timer"],
    ops_recovery: ["Operational recovery", "event_driven", "paused"],
    outbound_monitor: ["Outbound Intraday Bounce & Reply Monitor", "systemd_timer"],
    outbound_prep: ["Outbound Prep Pre-Warm", "systemd_timer"],
    outbound_seed_test: ["Outbound Weekly B2B Seed Placement Probe", "systemd_timer"],
    outbound_send: ["Outbound Detached Gmail Sender", "event_driven"],
    outbound_stage1: ["Outbound Stage 1: Prep, QA & Domain Health", "systemd_timer"],
    outbound_stage2: ["Outbound Stage 2: Preflight & Detached Send Launch", "systemd_timer"],
    outbound_stage3: ["Outbound Stage 3: At-Most-Once Daily Outbound Review", "systemd_hook"],
    quota_poll: ["Direct AI Provider Quota Endpoint Poll", "systemd_timer"],
    remediate_failed: ["Failed Router Entry Remediation", "systemd_timer"],
    review_triage: ["CRM Review Queue Triage & Anomaly Sweep", "systemd_timer"],
    telemetry_sync: ["Workstation Telemetry & AI Session Sync", "systemd_timer"],
    verify_maintain: ["Weekly Verification Skill Maintenance", "systemd_timer"],
    wbr_export: ["Weekly WBR Deck & Dashboard Export", "systemd_timer"],
  }

  const states = {
    operational: ['Operational','green'],
    building: ['Active Build','orange'],
    awaiting_verification: ['Awaiting Verification','blue'],
    blocked: ['Blocked','blocked'],
    queued: ['Queued','ink'],
    paused: ['Paused / Half-Built','peach'],
    not_built: ['Not Built','grey']
  }
  const views = {
    crm:'CRM', outbound:'Outbound', signals:'Signals', marketing:'Marketing', analytics:'Analytics', wbr:'WBR',
    tasks:'Daily Tasks', jobs:'Agent Jobs', workload:'Weekly Workload'
  }
  const opsTabs = ['jobs','tasks','workload']
  const tabLabels = {automations:'Automations', daily_tasks:'Daily Tasks', projects:'Projects', criteria:'Criteria'}
  const actionLabels = {
    activate:'Activate build wing', swap:'Swap active build wing',
    pause:'Pause active build wing', graduate:'Graduate build wing to operational'
  }
  const statusLabel = w => w.state==='queued' ? 'Queued #'+w.rank : w.state==='paused' ? 'Paused · Half-Built' : states[w.display][0]
  const pill = (label,color='grey') => `<span class="mc-pill mc-${color}">${escape(label)}</span>`
  const label = text => `<span class="mc-label">${escape(text)}</span>`
  const rankOrder = (a,b) => a.rank-b.rank
  const recent = d => d>cc.end-7 && d<=cc.end
  const isOpen = t => t.status!=='Done'
  const overdue = t => t.due<cc.end
  const available = view => opsTabs.includes(view) || cc.views[view]
  const go = (view,caption=views[view],name='') => available(view)
    ? `<button data-map-go="${view}" data-map-account="${escape(name)}">${escape(caption)} →</button>` : ''
  const tools = (w,omit) => w.links.filter(key=>key!==omit).map(key=>go(key)).join('')
  const bindings = w => ['required','advisory'].flatMap(weight=>
    (w[weight]?.split(' ') || []).map(slug=>({slug,weight}))
  ).sort((a,b)=>a.slug.localeCompare(b.slug))
  const bound = new Set(catalog.flatMap(w=>bindings(w).map(j=>j.slug)))
  const unbound = Object.keys(automations).filter(slug=>!bound.has(slug))
  function taskWing(t, account) {
    if (t.wing_id) return t.wing_id
    if (['reply','automatic','answer'].includes(t.kind)) return 'z_crm_pipeline_ops'
    if (['offer','issued'].includes(t.kind)) return 'w_trial_onboarding'
    if (['identified','attempt'].includes(t.kind)) {
      const touch = account?.history.findLast(row => row.kind==='attempt' && (row.taskId===t.id || row.day<=t.day))
      return touch?.channel==='LinkedIn' ? 'x_outbound_linkedin' : 'x_outbound_email'
    }
    return 'w_pipeline_closing'
  }
  function readMap() {
    const snapshot = cc.snapshot()
    const plan = cc.mapPlan()
    const capacity = cc.capacity()
    const accounts = new Map(snapshot.accounts.map(a=>[a.name,a]))
    const byTask = new Map(snapshot.tasks.map(t=>[t.id,taskWing(t,accounts.get(t.name))]))
    const tasks = snapshot.tasks.filter(isOpen).sort((a,b)=>a.due-b.due || a.priority-b.priority)
    const runs = snapshot.jobs.filter(j=>recent(j.finished) || j.finished==null || j.status==='Review')
    const wings = catalog.map(spec=>{
      const saved = plan[spec.id] || {}
      const state = saved.state || spec.state
      const criteria = spec.checks.map(([id,kind,title,detail,initial='unmet',required=true])=>({
        id,kind,title,detail,required,status:saved.checks?.[id] || initial
      }))
      const steps = (spec.project || []).slice(1).map((title,index)=>({title,index,done:!!saved.done?.[index]}))
      const remaining = steps.filter(step=>!step.done).length
      const required = criteria.filter(c=>c.required)
      const passed = required.filter(c=>c.status!=='unmet').length
      const building = state==='building'
      const display = building && !remaining && passed<required.length ? 'awaiting_verification' : state
      const daily = tasks.filter(t=>byTask.get(t.id)===spec.id)
      const jobs = bindings(spec)
      const live = runs.filter(j=>byTask.get(j.taskId)===spec.id)
      const active = live.filter(j=>j.status==='Running')
      const capped = spec.id==='z_agent_infra_ci' && capacity.some(q=>!q.left)
      const health = state==='operational' ? (capped ? 'Capped' : 'Healthy') : ''
      return {
        ...spec, state, display, health, building, saved, criteria, steps, remaining, passed, needed:required.length,
        daily, late:daily.filter(overdue), jobs, live, active,
        backlog: !building && remaining>0 ? remaining+1 : 0
      }
    })
    const alerts = []
    const gap = snapshot.work.available - snapshot.work.minutes - snapshot.work.planned
    if (gap<0) alerts.push({text:`My plan exceeds the week by ${-gap} minutes.`,view:'workload'})
    for (const c of capacity) {
      if (!c.left) alerts.push({text:c.provider+' has no room for another job in this window.',view:'workload'})
    }
    for (const j of runs) {
      if (j.status==='Failed') alerts.push({text:`${j.id} failed for ${j.name}.`,view:'jobs',name:j.name})
    }
    return {
      week:cc.week(cc.end), today:cc.date(cc.end), editable:cc.end===cc.latest, plan,
      tasks, runs, capacity, wings, alerts, accounts, snapshot,
      maxDaily:Math.max(1,...wings.map(w=>w.daily.length)),
      planned:wings.filter(w=>!w.building && !w.health).sort(rankOrder),
      building:wings.filter(w=>w.building).sort(rankOrder),
      unwired:wings.filter(w=>!w.jobs.length),
      find:id=>wings.find(w=>w.id===id)
    }
  }
  function strip(m) {
    const online = m.wings.filter(w=>w.health)
    const unhealthy = online.filter(w=>w.health!=='Healthy').length
    const running = m.runs.filter(j=>j.status==='Running').length
    const late = m.tasks.filter(overdue).length
    const quotas = m.capacity.map(q=>{
      const budget = q.used+q.pending+q.weekly
      const used = budget ? Math.round(100*(q.used+q.pending)/budget) : 0
      const note = `${q.used.toLocaleString('en-US')} tokens used · ${q.pending.toLocaleString('en-US')} reserved · ${q.session.toLocaleString('en-US')} left in 5h`
      return `<span title="${escape(note)}">${pill(q.provider+' · '+used+'%',!q.left?'orange':'green')}</span>`
    }).join('')
    return `<section class="mc-card mc-run-strip" data-panel="ops-run-strip" aria-label="RUN Control Strip">
      <div class="mc-strip-cell">${label('RUN Wings')}
        <strong>${online.length}/${m.wings.length} online</strong>
        <span class="mc-row">${unhealthy ? pill(unhealthy+' degraded/capped','orange') : pill('All online healthy','green')}</span>
      </div>
      <div class="mc-strip-cell">
        <button class="mc-strip-btn" data-act="strip-open-jobs" data-map-go="jobs">
          ${label('Automations & Pipeline')}
          <strong>${running?'<i class="mc-dot" aria-hidden="true"></i>':''}${running} running</strong>
          <span class="mc-row">${pill(m.runs.filter(j=>j.status==='Queued').length+' queued')}${pill(m.snapshot.work.runs+' runs this week')}${pill(m.runs.filter(j=>j.status==='Review').length+' for review','ink')}</span>
        </button>
        <div class="mc-row">
          <button class="mc-alerts ${m.alerts.length?'accent':''}" data-act="toggle-system-alerts" data-alert-count="${m.alerts.length}" aria-haspopup="dialog" aria-expanded="false">System Alerts (${m.alerts.length})</button>
        </div>
      </div>
      <button class="mc-strip-cell mc-strip-btn" data-act="strip-open-tasks" data-map-go="tasks">
        ${label('Human RUN Load')}
        <strong>${m.tasks.length} due @mike</strong>
        <span class="mc-row">${pill(late+' overdue',late?'orange':'green')}${pill(m.tasks.filter(t=>!t.job).length+' personal','ink')}${pill(m.tasks.filter(t=>t.job).length+' delegated')}</span>
      </button>
      <button class="mc-strip-cell mc-strip-btn" data-act="strip-open-workload" data-map-go="workload">
        ${label('AI Quota Saturation')}
        <span class="mc-row">${quotas}</span>
        <span class="mc-stats">Used and reserved · ${m.week}</span>
      </button>
    </section>`
  }
  const meter = (value,max,style='') => `<span class="mc-track" aria-hidden="true"><span class="${style}" style="width:${value ? Math.max(10,Math.round(100*value/max)) : 0}%"></span></span>`
  const badges = w => `${pill(statusLabel(w),states[w.display][1])}${w.health?pill(w.health,w.health==='Healthy'?'green':'orange'):''}${w.jobs.length?'':pill('Unwired','grey')}`
  const entity = (kind,id) => `data-ops-entity-kind="${kind}" data-ops-entity-id="${id}"`
  const wingLink = (w,tab='automations') => `data-map-wing="${w.id}" data-map-tab="${tab}" ${entity('wing',w.id)} aria-haspopup="dialog"`
  function bay(w,m) {
    const telemetry = w.health || w.building
    const runs = w.live.filter(j=>recent(j.finished)).length
    const running = w.active[0]
    const jobCount = w.jobs.length+' '+(w.jobs.length===1?'job':'jobs')
    return `<div class="mc-wing-bay mc-state-${w.display}" data-wired="${!!w.jobs.length}">
      <button class="mc-bay-main" ${wingLink(w)} data-wing-id="${w.id}" data-wing-state="${w.display}" data-wing-health="${w.health.toLowerCase()||'not_operational'}" data-running-count="${w.active.length}" aria-pressed="false">
        <span class="mc-bay-title-row">${pill(w.zone,w.zone.toLowerCase())}<span class="mc-bay-name">${escape(w.title)}</span></span>
        <span class="mc-bay-badges">${badges(w)}</span>
        ${telemetry?'':`<span class="mc-stats"><span>${w.backlog} backlog</span><span>${w.criteria.length} criteria</span><span>${jobCount} wired</span>${w.daily.length?`<span>${w.daily.length} daily</span>`:''}</span>`}
        ${w.state==='paused'?`<span class="mc-muted">Paused · ${escape(w.saved.reason)}</span>`:''}
      </button>
      ${telemetry?`<div class="mc-bay-telemetry">
        <button class="mc-meter-box" ${wingLink(w)} data-wing-pulse="${w.id}" aria-label="${escape(w.title)} · Machine Pulse · ${jobCount} wired · ${runs} runs this week · ${w.active.length} running">
          <span class="mc-meter-head">${label('Machine Pulse')}<span>${running?`<i class="mc-dot"></i>${w.active.length} running`:jobCount}</span></span>
          <span class="mc-stats">${running?`${escape(running.provider)} · ${escape(running.id)}`:`<span>${runs} ${runs===1?'run':'runs'} this week</span><span>${w.live.some(j=>j.status==='Queued')?'queued':'idle'}</span>`}</span>
        </button>
        <button class="mc-meter-box" ${wingLink(w,'daily_tasks')} data-wing-friction="${w.id}" data-act="open-wing-friction" aria-label="${escape(w.title)} · Human Friction · ${w.daily.length} open · ${w.late.length} overdue">
          <span class="mc-meter-head">${label('Human Friction')}<span>${w.daily.length} open</span></span>
          ${meter(w.daily.length,m.maxDaily,w.late.length?'mc-hot':'')}
          <span class="mc-stats">${w.late.length?w.late.length+' overdue':'on SLA'}</span>
        </button>
      </div>`:''}
      ${w.building?`<button class="mc-build-progress" ${wingLink(w,'criteria')} data-wing-build-progress="${w.id}">
        <span class="mc-meter-head">${label('Graduation Criteria')}<span>${w.passed}/${w.needed} verified</span></span>${meter(w.passed,w.needed,'mc-completed')}
      </button>`:''}
    </div>`
  }
  function zone([code,id,title],m) {
    const wings = m.wings.filter(w=>w.zone===code)
    const building = wings.filter(w=>w.display==='building').length
    const waiting = wings.filter(w=>w.display==='awaiting_verification').length
    return `<section class="mc-zone mc-zone-${code.toLowerCase()}" data-map-zone="${id}" aria-labelledby="mc-zone-${code}">
      <header class="mc-zone-head">
        <div class="mc-zone-title-group"><span class="mc-zone-code">${code}</span><div>
          <h3 id="mc-zone-${code}">${escape(title)}</h3>
          <p>${wings.map(w=>escape(w.short)).join(' · ')}</p>
        </div></div>
        <div class="mc-zone-counts"><span>${wings.filter(w=>w.health).length}/${wings.length} online</span>
          ${building?pill(building+' building','orange'):''}${waiting?pill(waiting+' awaiting verification','blue'):''}
        </div>
      </header>
      <div class="mc-wing-grid">${wings.map(w=>bay(w,m)).join('')}</div>
    </section>`
  }
  function blueprint(m) {
    return `<section class="mc-card mc-complex" data-panel="ops-mega-complex" aria-label="Mega-Complex Capability Blueprint">
      <div class="mc-toolbar">
        <div>${label('GTM Business-Unit Facility · Machine Blueprint')}
          <div class="mc-complex-legend">${Object.values(states).map(([name,color])=>pill(name,color)).join('')}</div>
        </div>
        <div class="mc-row"><span class="mc-stats">Sample pulse · ${m.week}</span><button data-act="open-unwired" aria-haspopup="dialog">Unwired (${m.unwired.length})</button></div>
      </div>
      <div class="mc-upper-grid">${zone(zones[0],m)}${zone(zones[1],m)}</div>
      <p class="mc-conduit">X Outbound &amp; Sourcing + Y Content &amp; Inbound → W Pipeline Nurture &amp; Closing</p>
      ${zone(zones[2],m)}
      <p class="mc-conduit">Powered by Z Platform &amp; Control (CRM 7-Stage Pipeline · Analytics WBR · Agent CI)</p>
      ${zone(zones[3],m)}
    </section>`
  }


  function machine(job) {
    const [name,schedule,state='active'] = automations[job.slug]
    const trigger = {
      systemd_timer:'Scheduled',systemd_hook:'After the prior step',
      on_demand:'On demand',event_driven:'On an event'
    }[schedule]
    return `<details class="mc-machine" data-job-slug="${job.slug}">
      <summary ${entity('job',job.slug)}><span class="mc-mono">${escape(job.slug)}</span> ${pill(job.weight)}</summary>
      <p>${escape(name)}</p>
      <div class="mc-row">${pill(state,state==='active'?'green':'grey')}${pill(trigger,'ink')}</div>
    </details>`
  }
  function automationList(w,m) {
    const recentRuns = w.live.slice().reverse().map(j=>`<details class="mc-machine" data-map-run="${escape(j.id)}">
      <summary><span class="mc-mono">${escape(j.id)} · ${escape(j.provider)}</span> ${pill(j.status,j.status==='Approved'?'green':'orange')}<br>
      ${escape(j.name)} · ${escape(j.title)}</summary>
      <p>${escape(j.result||j.prompt)}</p>
      <div class="mc-row">${go('jobs','Agent Jobs',j.name)}${go('crm','Account history',j.name)}</div>
    </details>`).join('')
    return `<div class="mc-subpanel">
        <div class="mc-toolbar">${label('Bound Machine Jobs')}${go('jobs','Open Agent Jobs')}</div>
        ${w.jobs.map(machine).join('')||'<p class="mc-muted">No automated jobs bound to this wing yet.</p>'}
      </div>
      ${recentRuns?`<div class="mc-subpanel">${label('Agent work on daily tasks · '+m.week)}${recentRuns}</div>`:''}`
  }
  function taskList(w,m,late,owner) {
    const selected = (late?w.late:w.daily).filter(t=>owner==='all'||(owner==='agent')===!!t.job)
    return `<div class="mc-toolbar">${label('Human RUN Daily Tasks on Wing')}${go('tasks','Open in Daily Tasks')}</div>
      ${w.daily.length?`<div class="mc-row">
        <button data-map-late="false" aria-pressed="${!late}">Open · ${w.daily.length}</button>
        ${w.late.length?`<button data-map-late="true" aria-pressed="${late}" data-act="drawer-open-overdue-tasks">${w.late.length} overdue</button>`:''}
        <select aria-label="Owner" id="mc-owner">${[['all','All owners'],['mine','Mine'],['agent','Agent']].map(([id,title])=>`<option value="${id}" ${owner===id?'selected':''}>${title}</option>`).join('')}</select>
      </div>`:''}
      ${selected.map(t=>`<div class="mc-task-row">
        <button class="mc-record" data-map-task="${escape(t.id)}" ${entity('project_item',t.id)} data-map-go="tasks" data-map-account="${escape(t.name)}">
          <span class="mc-row">${pill(t.status,'ink')}${pill('P'+t.priority,'orange')}${pill(t.job?'Agent':'@mike')}${pill('Due '+cc.date(t.due),overdue(t)?'orange':'grey')}</span>
          <strong>${escape(t.title)}</strong>
          <span class="mc-stats"><span>${escape(t.name)} · ${escape(t.id)}</span><span>${t.estimate} min</span></span>
        </button>
        <div class="mc-row">${go('crm','Account history',t.name)}${t.job?go('jobs','Agent job',t.name):''}</div>
      </div>`).join('')||`<p class="mc-muted">${w.daily.length?'No tasks match this owner and due date.':'Zero open human daily tasks on this wing.'}</p>`}`
  }
  function projectTree(w,m,drawer) {
    if (!w.project) return '<p class="mc-muted">No capability projects assigned to this wing yet.</p>'
    const progress = !w.remaining?'done':w.building?'active':'inbox'
    const plane = w.building||w.state==='paused'?'build':'backlog_v2'
    return `<div class="mc-project" data-map-project="${w.id}">
      <div class="mc-record">
        <span class="mc-row">${pill(plane,'ink')}${pill(progress,progress==='inbox'?'grey':'green')}${pill(`${w.remaining}/${w.steps.length} open`)}</span>
        <strong>${escape(w.project[0])}</strong>
      </div>
      <div class="mc-tree">${w.steps.map(step=>`<div class="mc-step">
        <div>${pill(step.done?'done':progress,step.done?'green':'grey')} ${escape(step.title)}</div>
        ${w.building&&m.editable?`<button data-map-step="${step.index}" data-target="${w.id}" aria-label="${step.done?'Reopen':'Complete'} ${escape(step.title)}">${step.done?'Reopen':'Mark done'}</button>`:''}
      </div>`).join('')}</div>
      ${drawer?`<p class="mc-muted">These sample project tasks track the build. The checks under Criteria verify the result.</p>`:''}
    </div>`
  }
  function criteriaList(w,m,drawer) {
    return w.criteria.map(c=>`<div class="mc-criterion-card" data-criterion-done="${c.status!=='unmet'}">
      <details>
        <summary ${entity('criterion',c.id)}>${pill(c.status,c.status==='unmet'?'grey':c.status==='passed'?'green':'peach')} ${pill(c.kind)} ${c.required?'':pill('optional','blue')}
          <strong>${escape(c.title)}</strong>
        </summary>
        <p>${escape(c.detail)}</p>
        ${c.status==='forced_override'?`<p class="mc-muted">Override · ${escape(w.saved.reason)}</p>`:''}
      </details>
      ${m.editable?`<button class="${c.status==='unmet'?'accent':''}" data-map-check="${c.id}" data-target="${w.id}" aria-label="${c.status==='unmet'?(drawer?'Verify':'Pass'):(drawer?'Reset':'Unmet')} · ${escape(c.title)}">${c.status==='unmet'?(drawer?'Verify':'Pass'):(drawer?'Reset':'Unmet')}</button>`:''}
    </div>`).join('')
  }
  function probe(w,m) {
    const history = m.snapshot.accounts.flatMap(a=>a.history).filter(e=>recent(e.day))
    const events = kind => history.filter(e=>e.kind===kind).length
    const attempts = m.snapshot.totals.All.attempts
    const touches = name => attempts.filter(e=>e.channel===name).length
    const duplicate = m.tasks.length-new Set(m.tasks.map(t=>t.name)).size
    const missing = w.jobs.filter(j=>j.weight==='required' && automations[j.slug][2]).length
    const details = {
      x_outbound_email:`${touches('Email')} email attempts and ${events('reply')} replies across channels. Test a retry to verify delivery.`,
      x_outbound_linkedin:`${touches('LinkedIn')} of 25 LinkedIn touches recorded this week.`,
      x_outbound_x:`${touches('X')} of 25 X touches recorded this week.`,
      x_outbound_phone:'No call recordings or referral costs in the sample.',
      x_signals_workspace:'The sample has no dated source receipts to verify collection time.',
      y_content_engine:'The sample contains no production publishing receipts.',
      y_website_inbound:`${events('received')} inbound requests. No web form events link them to website visits.`,
      w_pipeline_closing:`${w.daily.length} open tasks on this wing. ${duplicate} duplicate open tasks across the account list. No scheduled reconciliation logs in the sample.`,
      w_trial_onboarding:`${events('offer')} offers and ${events('issued')} confirmed grants. Day-level records cannot verify five-minute delivery.`,
      w_voc_objections:`${events('qualified')} qualifying calls. No original call transcripts in this sample.`,
      z_crm_pipeline_ops:`${m.snapshot.accounts.length} accounts and ${history.length} activities. ${duplicate} duplicate open tasks.`,
      z_analytics_wbr:`${m.snapshot.work.completed} tasks closed. ${m.snapshot.work.runs} agent results. ${events('paid')} first payments.`,
      z_agent_infra_ci:`${m.capacity.filter(c=>c.left>0).length} of ${m.capacity.length} providers have capacity left in both windows.`
    }
    return `<div class="mc-probe" role="status" tabindex="-1">
      <strong>Sample checks · ${m.week}</strong>
      <p>${escape(details[w.id])}</p>
      <p>${missing} inactive required jobs. ${w.needed-w.passed} of ${w.needed} required checks still need review. Only manual verification changes the build.</p>
    </div>`
  }
  const probeButton = (w,drawer) => `<button class="primary" data-act="${drawer?'drawer':'build'}-run-probes" data-map-probe="${w.id}">Run Probes</button>`
  const buildAction = (action,caption,id='') => `<button data-act="build-open-${action}" data-map-action="${action}" data-target="${id}" class="${action==='graduate'?'accent':''}" aria-haspopup="dialog">${caption}</button>`
  function build(m,w) {
    const queued = m.planned.filter(p=>p.state==='queued')
    return `<section class="mc-card mc-build" data-panel="ops-build-panel" aria-label="Build and verification">
      <div class="mc-toolbar">
        <div>${label(`Build and verification (${m.building.length})`)}
          ${m.building.length>1?`<div class="mc-row">${m.building.map(p=>`<button data-act="build-focus-wing" data-map-focus="${p.id}" aria-pressed="${p===w}">#${p.rank} ${escape(p.title)}</button>`).join('')}</div>`:''}
          ${w?`<button class="mc-build-name" ${wingLink(w,'projects')}><strong>${escape(w.title)}</strong>${badges(w)}${pill(w.passed+'/'+w.needed+' criteria')}${pill(w.id,'ink')}</button>`:
            `<p class="mc-muted">${m.planned.length?'No capability wing is currently building.':'All wings are operational.'}</p>`}
        </div>
        <div class="mc-row mc-actions">
          ${m.editable&&m.planned.length?buildAction('activate','Activate Wing'):''}
          ${w?probeButton(w,false):''}
          ${m.editable&&w?`${m.planned.length?buildAction('swap','Swap Wing',w.id):''}${buildAction('pause','Pause',w.id)}${buildAction('graduate','Graduate',w.id)}`:''}
        </div>
      </div>
      <p class="mc-muted">${m.editable?'Sample builds and verification stay in this tab.':'Closed week. Build and verification are read-only.'}</p>
      <div class="mc-build-grid">
        <div class="mc-subpanel">${label('Mandatory Behavioral Graduation Criteria')}
          <div data-map-results></div>
          ${w?criteriaList(w,m,false):'<p class="mc-muted">Choose a wing on the map to inspect its criteria.</p>'}
        </div>
        <div class="mc-stack">
          <div class="mc-subpanel">
            <div class="mc-toolbar">${label('Critical-Path Build Tree (Project → Project Task)')}${w?`<button ${wingLink(w,'projects')}>View Projects</button>`:''}</div>
            ${w?projectTree(w,m,false):'<p class="mc-muted">No active build projects.</p>'}
          </div>
          <div class="mc-subpanel" data-panel="ops-next-up-queued">
            ${label('Next Up · Queued Wings')}
            ${queued.map(p=>`<button class="mc-record" ${wingLink(p,'projects')}>
              <span class="mc-row">${pill('#'+p.rank,'ink')}${pill(p.zone)}<strong>${escape(p.title)}</strong></span>
              <span class="mc-stats">${p.backlog} backlog</span>
            </button>`).join('')||'<p class="mc-muted">No queued wings waiting next.</p>'}
          </div>
        </div>
      </div>
    </section>`
  }


  const closeButton = action => `<button type="button" data-act="${action}" data-map-close>Close</button>`
  function drawer(w,m,p) {
    const counts = {automations:w.jobs.length,daily_tasks:w.daily.length,projects:w.project?1:0,criteria:w.criteria.length}
    const tabs = Object.keys(tabLabels).map(tab=>`<button role="tab" id="mc-tab-${tab}" aria-controls="mc-pane" aria-selected="${p.tab===tab}" tabindex="${p.tab===tab?0:-1}" data-wing-tab="${tab}">${tabLabels[tab]} (${counts[tab]})</button>`).join('')
    const body = {
      automations:()=>automationList(w,m),
      daily_tasks:()=>taskList(w,m,p.late,p.owner),
      projects:()=>`<div class="mc-toolbar">${label('Capability Projects & Subtasks')}</div>${projectTree(w,m,true)}`,
      criteria:()=>`<div class="mc-toolbar">${label('Graduation Criteria')}${probeButton(w,true)}</div>
        <div data-map-results></div>
        <p class="mc-muted">${w.passed}/${w.needed} required checks met. ${m.editable?'Verification changes the sample plan only.':'This week is closed.'}</p>
        ${criteriaList(w,m,true)}`
    }
    return `<div class="mc-overlay-content" data-panel="ops-wing-drawer" data-wing-drawer-id="${w.id}">
      <header class="mc-drawer-head">
        <div>${label('Wing Drilldown · '+w.zone+' · '+w.id)}
          <h3 id="mc-dialog-title">${escape(w.title)}</h3>
          <div class="mc-bay-badges">${badges(w)}${pill('Rank #'+w.rank)}</div>
        </div>${closeButton('close-wing-drawer')}
      </header>
      ${p.back?'<div class="mc-row"><button data-map-back>← Unwired</button></div>':''}
      <div class="mc-drawer-tabs" role="tablist" aria-label="Wing drilldown tabs">${tabs}</div>
      <p class="mc-muted">${escape(w.about)}</p>
      <div class="mc-row mc-links">${tools(w,p.tab==='daily_tasks'?'tasks':p.tab==='automations'?'jobs':'')}</div>
      <div id="mc-pane" class="mc-stack" data-panel="ops-wing-tab-${p.tab.replace('_','-')}" role="tabpanel" tabindex="0" aria-labelledby="mc-tab-${p.tab}">
        ${body[p.tab]()}
      </div>
      ${m.editable&&!w.health?`<div class="mc-row mc-actions">${w.building?`<button data-map-build="${w.id}">Build and verification →</button>`:buildAction('activate','Activate Wing',w.id)}</div>`:''}
      ${w.saved.reason?`<p class="mc-muted">Last change · ${escape(w.saved.reason)}</p>`:''}
    </div>`
  }
  function unwiredDrawer(m) {
    return `<div class="mc-overlay-content" data-panel="ops-unwired">
      <header class="mc-drawer-head"><div>${label('GTM Business-Unit Facility')}<h3 id="mc-dialog-title">Unwired wings (${m.unwired.length})</h3></div>${closeButton('close-unwired')}</header>
      <p class="mc-muted">These wings have no automated jobs assigned. A person can still do the work. Select a wing to see its tasks and checks.</p>
      ${m.unwired.map(w=>`<button class="mc-record" ${wingLink(w,'criteria')}>
        <span class="mc-row">${pill(w.zone,w.zone.toLowerCase())}<strong>${escape(w.title)}</strong></span>
        <span class="mc-row">${pill(statusLabel(w),states[w.display][1])}${pill(w.criteria.length+' criteria')}${pill('0 jobs wired')}</span>
      </button>`).join('')}
      <h4>Jobs without a wing (${unbound.length})</h4>
      ${unbound.map(slug=>machine({slug,weight:'unassigned'})).join('')}
    </div>`
  }
  function alertsDrawer(m) {
    return `<div class="mc-overlay-content" data-panel="ops-system-alerts-drawer">
      <header class="mc-drawer-head"><div>${label('Operational Alerts')}<h3 id="mc-dialog-title">System Alerts ${pill(m.alerts.length+' open',m.alerts.length?'orange':'green')}</h3></div>${closeButton('close-system-alerts')}</header>
      ${m.alerts.map(a=>`<div class="mc-subpanel"><p>${escape(a.text)}</p>${go(a.view,views[a.view],a.name)}</div>`).join('')||'<p class="mc-muted">No failed agent runs or capacity alerts in this sample week. Overdue tasks appear under Human RUN Load.</p>'}
      <div class="mc-row">${go('jobs','Open Agent Jobs')}${go('workload')}${go('tasks')}</div>
    </div>`
  }
  function actionDialog(m,p) {
    const w=m.find(p.id)
    const target=p.action==='activate'||p.action==='swap'
    const graduate=p.action==='graduate'
    const mandatory=p.action==='swap'||p.action==='pause'
    return `<div class="mc-overlay-content" data-panel="ops-wing-action-modal">
      <header class="mc-drawer-head"><div>${label('Build and verification')}<h3 id="mc-dialog-title">${actionLabels[p.action]}</h3></div>${closeButton('close-action')}</header>
      <form class="mc-stack" novalidate>
        ${p.action==='activate'?'':`<strong>${escape(w.title)}</strong>`}
        ${target?`<label>${p.action==='swap'?'Target Wing to Activate':'Wing to Activate'}
          <select name="target" id="mc-${p.action}-target">${m.planned.map(t=>`<option value="${t.id}" ${p.id===t.id?'selected':''}>#${t.rank} · ${escape(t.title)}</option>`).join('')}</select></label>`:''}
        ${graduate?`
          <p>Required criteria met · ${w.passed}/${w.needed}</p>
          ${w.remaining?`<label class="mc-checkbox"><input name="accept" type="checkbox"> <span>Move ${w.remaining} unfinished project ${w.remaining===1?'task':'tasks'} back to the backlog. Daily tasks stay open.</span></label>`:''}
          ${w.passed<w.needed?`<label class="mc-checkbox"><input type="checkbox" name="force"> <span>Force graduate override (requires reason)</span></label>`:''}`:''}
        <label><span data-reason-label>${mandatory?'Reason *':'Reason (optional)'}</span>
          <input id="mc-modal-reason" name="reason" type="text" maxlength="220" autocomplete="off" placeholder="Reason for the audit log" ${mandatory?'required':''}>
        </label>
        <p class="mc-muted">${p.action==='activate'?'Independent wings can build in parallel. ':p.action==='swap'?'The selected build will pause. ':''}This changes the sample plan only.</p>
        <span role="alert" hidden></span>
        <div class="mc-row"><button class="accent" type="submit">Confirm</button><button type="button" data-map-cancel>Cancel</button></div>
      </form>
    </div>`
  }
  cc.views.map = root => {
    root.innerHTML='<div class="cc-map" data-panel="ops-operating-map"><div class="mc-board"></div><dialog aria-modal="true" role="dialog"></dialog></div>'
    const app=root.querySelector('.cc-map')
    const board=app.querySelector('.mc-board')
    const dialog=app.querySelector('dialog')
    let m, focused, panel, trigger
    const focus = (node,show=false) => {
      if (!node) return
      node.focus({preventScroll:true})
      if(show) node.scrollIntoView?.({block:'nearest'})
    }
    const focusBuild = () => {
      const target=board.querySelector('.mc-build')
      target.tabIndex=-1
      focus(target)
      target.scrollIntoView?.({block:'start'})
    }
    function draw() {
      m=readMap()
      const current=m.building.find(w=>w.id===focused) || m.building[0]
      focused=current?.id
      board.innerHTML=strip(m)+blueprint(m)+build(m,current)
      selectWing()
    }
    function selectWing() {
      for (const b of board.querySelectorAll('.mc-bay-main')) {
        const selected=panel?.type==='wing' && panel.id===b.dataset.wingId
        b.setAttribute('aria-pressed',String(selected))
        b.parentElement.classList.toggle('mc-selected',selected)
      }
      board.querySelector('[data-act="toggle-system-alerts"]').setAttribute('aria-expanded',String(panel?.type==='alerts'))
    }
    function show(next,source,selector='[data-map-close]',preserve=false) {
      if(!panel) trigger=source
      const y=preserve?dialog.scrollTop:0
      panel=next
      selectWing()
      dialog.className=panel.type==='action'?'mc-modal':'mc-drawer'
      dialog.innerHTML=panel.type==='wing'?drawer(m.find(next.id),m,next)
        :panel.type==='action'?actionDialog(m,next)
        :panel.type==='alerts'?alertsDrawer(m):unwiredDrawer(m)
      dialog.setAttribute("aria-labelledby","mc-dialog-title")
      if (!dialog.open) {
        if (dialog.showModal) dialog.showModal()
        else dialog.setAttribute('open','')
      }
      dialog.scrollTop=y
      focus(dialog.querySelector(selector))
    }
    function close(restore=true) {
      const prior=panel
      panel=null
      if (dialog.open) {
        if (dialog.close) dialog.close()
        else dialog.removeAttribute('open')
      }
      dialog.replaceChildren()
      dialog.removeAttribute("aria-labelledby")
      selectWing()
      if (restore) focus(trigger?.isConnected?trigger:board.querySelector(`[data-wing-id="${prior?.id}"]`),true)
    }
    function back() {
      if (panel.back) {
        const {type,id}=panel
        show(panel.back,null,type==='wing'?`[data-map-wing="${id}"]`:'[data-map-action]',true)
      } else close()
    }
    function navigate(b) {
      const {mapGo:view,mapAccount:name}=b.dataset
      if (panel) close(false)
      const target=name||cc.selected
      if (opsTabs.includes(view)) cc.go('operations',target,view)
      else cc.go(view,target)
    }
    function update(w,patch,selector) {
      if(!m.editable)return
      cc.updateMapPlan({...m.plan,[w.id]:{...w.saved,...patch}})
      draw()
      if(panel) show(panel,null,selector,true)
      else focus(board.querySelector(selector),true)
    }
    function applyAction(form) {
      if(!m.editable || panel.type!=='action')return
      const {action,id}=panel
      const w=m.find(id)
      const data=new FormData(form)
      const reason=data.get('reason').trim()
      const target=data.get('target')
      const error=(message,name)=>{
        const row=form.querySelector('[role=alert]')
        row.hidden=false
        row.textContent=message
        focus(form.elements.namedItem(name),true)
      }
      if(action==='graduate') {
        if(w.remaining && !data.has('accept'))return error('Review the remaining work before graduating.','accept')
        if(w.passed<w.needed&&!data.has('force'))return error('Verify the remaining criteria or record an override.','force')
      }
      if((action==='pause'||action==='swap'||data.has('force'))&&!reason)return error('Enter a reason for this change.','reason')
      const plan={...m.plan}
      if(action==='swap'||action==='pause')plan[id]={...w.saved,state:'paused',reason}
      if(action==='graduate'){
        const checks={...w.saved.checks}
        for(const c of w.criteria) if(c.required&&c.status==='unmet')checks[c.id]='forced_override'
        plan[id]={...w.saved,state:'operational',reason,checks}
      }
      if(target){
        if(!m.planned.some(p=>p.id===target))return error('Choose a wing to activate.','target')
        plan[target]={...plan[target],state:'building',reason}
      }
      close(false)
      cc.updateMapPlan(plan)
      focused=target
      draw()
      focusBuild()
    }
    app.onsubmit=event=>{
      event.preventDefault()
      if(panel?.type==='action')applyAction(event.target)
    }
    app.onchange=event=>{
      const field=event.target
      if(field.id==='mc-owner')show({...panel,owner:field.value},null,'#mc-owner',true)
      if(field.name==='force'){
        dialog.querySelector('#mc-modal-reason').required=field.checked
        dialog.querySelector('[data-reason-label]').textContent=field.checked?'Reason *':'Reason (optional)'
      }
    }
    app.onclick=event=>{
      if(event.target===dialog){
        const r=dialog.getBoundingClientRect()
        if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close()
        return
      }
      const b=event.target.closest('button')
      if(!b||b.disabled)return
      const d=b.dataset
      if(d.mapClose!=null)return close()
      if(d.mapCancel!=null||d.mapBack!=null)return back()
      if(d.mapGo)return navigate(b)
      if(d.act==='toggle-system-alerts')return show({type:'alerts'},b)
      if(d.act==='open-unwired')return show({type:'unwired'},b)
      if(d.mapWing) {
        const w=m.find(d.mapWing)
        return show({type:'wing',id:w.id,tab:d.mapTab,late:!!d.wingFriction&&!!w.late.length,owner:'all',back:panel},b)
      }
      if(d.wingTab)return show({...panel,tab:d.wingTab},null,`[data-wing-tab="${d.wingTab}"]`)
      if(d.mapLate!=null)return show({...panel,late:d.mapLate==='true'},null,`[data-map-late="${d.mapLate}"]`,true)
      if(d.mapBuild||d.mapFocus) {
        if(panel)close(false)
        focused=d.mapBuild||d.mapFocus
        draw()
        if(d.mapFocus)focus(board.querySelector(`[data-map-focus="${focused}"]`),true)
        else focusBuild()
        return
      }
      if(d.mapProbe){
        const box=(panel?dialog:board).querySelector('[data-map-results]')
        box.innerHTML=probe(m.find(d.mapProbe),m)
        focus(box.firstElementChild,true)
        return
      }
      if(!m.editable)return
      if(d.mapAction)return show({type:'action',action:d.mapAction,id:d.target,back:panel},b)
      const w=m.find(d.target)
      if(d.mapStep!=null&&w.building) {
        const done={...w.saved.done,[d.mapStep]:!w.steps[d.mapStep].done}
        return update(w,{done},`[data-map-step="${d.mapStep}"]`)
      }
      if(d.mapCheck) {
        const c=w.criteria.find(check=>check.id===d.mapCheck)
        const checks={...w.saved.checks,[c.id]:c.status==='unmet'?'passed':'unmet'}
        return update(w,{checks},`[data-map-check="${c.id}"]`)
      }
    }
    dialog.oncancel=e=>{e.preventDefault();back()}
    dialog.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();back();return}
      const keys=Object.keys(tabLabels)
      if(e.target.dataset.wingTab&&['Home','End','ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault()
        const i=keys.indexOf(e.target.dataset.wingTab)
        const tab=e.key==='Home'?keys[0]:e.key==='End'?keys.at(-1):keys[(i+keys.length+(e.key==='ArrowRight'?1:-1))%keys.length]
        return show({...panel,tab},null,`[data-wing-tab="${tab}"]`)
      }
      if(e.key!=='Tab')return
      const list=[...dialog.querySelectorAll('button:not([disabled]),select,input,summary,[tabindex="0"]')].filter(el=>!el.closest('[hidden]')&&el.tabIndex!==-1)
      if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();focus(list.at(-1),true)}
      if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();focus(list[0],true)}
    }
    draw()
  }

})()
