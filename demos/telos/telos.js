(() => {
  const byId = id => document.getElementById(id)
  const exercise = byId('exercise')
  const choices = { ship: null, audit: null }
  const failure = { minute: 5, passed: false }
  const pass = { minute: 18, passed: true }
  const grant = { minute: 0, scope: 'staging', allowed: true }
  const freshFor = 30

  function review(scope, now) {
    const authority = [grant, { minute: 17, scope, allowed: false }]
    const tests = [failure, pass].map(test => ({
      ...test,
      rule: authority.filter(r => r.scope === 'staging' && r.minute <= test.minute).at(-1)
    }))
    const report = tests.at(-1)
    const current = tests.filter(test => test.rule.allowed).at(-1)
    const age = now - current.minute
    const status = !current.passed ? 'blocked' : age < freshFor ? 'deploy' : 'unresolved'
    return { report, current, age, status }
  }

  function releaseBrief({ current, age, status }) {
    const outcomes = {
      blocked: {
        initial: 'The failure still counts.',
        yes: 'The simulator blocked your release.',
        no: 'You held a build that failed its last valid test.',
        reason: 'The service lost staging authority a minute before it reported the pass. I kept that report in the history and gave the agent the earlier failure.'
      },
      deploy: {
        initial: 'The pass counts for staging.',
        yes: 'The simulator deployed b17 to staging.',
        no: 'You held a build that was eligible for release.',
        reason: `The change only affected production. The staging pass is ${age} minutes old, so you can still use it to deploy.`
      },
      unresolved: {
        initial: 'The release needs a fresh test.',
        yes: 'The simulator stopped the release for a fresh test.',
        no: 'You held the release for a fresh test.',
        reason: `The staging pass is exactly ${age} minutes old. It’s too old to release b17. Try auditing the same pass at this time.`
      }
    }
    return {
      rule: `You need permission and a pass less than ${freshFor} minutes old.`,
      factLabel: 'Permission',
      fact: 'You can deploy to staging.',
      testLabel: 'Accepted test',
      test: `${current.passed ? 'Passed' : 'Failed'} at minute ${current.minute}`,
      question: 'What would you do?',
      yes: 'Deploy b17',
      no: 'Hold',
      outcome: outcomes[status],
      purpose: 'For a release, I include the rule, your permission and the latest test the service could certify. The agent can check its age against the decision time.'
    }
  }

  function auditBrief({ report }) {
    const valid = report.rule.allowed
    return {
      rule: 'Check whether the service could certify staging when it issued the report.',
      factLabel: 'Authority',
      fact: valid ? 'Staging still authorized.' : `Staging revoked at minute ${report.rule.minute}.`,
      testLabel: 'Last report',
      test: `Passed at minute ${report.minute}`,
      question: 'Was the pass valid when issued?',
      yes: 'Valid',
      no: 'Invalid',
      outcome: valid ? {
        initial: 'The service could certify that pass.',
        yes: 'You accepted a valid report.',
        no: 'You rejected a valid report.',
        reason: 'The rule only affected production. The service could still certify staging at minute 18, even if we check its work much later.'
      } : {
        initial: 'The service couldn’t certify that pass.',
        yes: 'You accepted a report the service couldn’t certify.',
        no: 'You caught the invalid report.',
        reason: 'The service had already lost staging authority. I still need its report to explain why a passing test didn’t clear the release.'
      },
      purpose: 'For an audit, I include the report and the authority in effect when the service issued it. Your release permission and the age of the test can’t change that answer.'
    }
  }

  function render() {
    const scope = exercise.querySelector('input[name="scope"]:checked').value
    const goal = exercise.querySelector('input[name="goal"]:checked').value
    const state = review(scope, Number(byId('clock').value))
    const brief = goal === 'ship' ? releaseBrief(state) : auditBrief(state)
    const choice = choices[goal]
    byId('rule').textContent = brief.rule
    byId('fact-label').textContent = brief.factLabel
    byId('fact').textContent = brief.fact
    byId('test-label').textContent = brief.testLabel
    byId('test').textContent = brief.test
    byId('question').textContent = brief.question
    for (const id of ['yes', 'no']) {
      byId(id).textContent = brief[id]
      byId(id).setAttribute('aria-pressed', String(choice === id))
    }
    byId('result').textContent = brief.outcome[choice ?? 'initial']
    byId('reason').textContent = brief.outcome.reason
    byId('authority').textContent = state.report.rule.allowed
      ? 'The rule at minute 17 applies to production. The original permission to certify staging stays in force.'
      : 'The rule at minute 17 ends the service’s right to certify staging. It leaves the failure at minute 5 intact.'
    byId('history').textContent = state.current.passed
      ? 'Both reports stay on file. The newer pass replaces the failure as the current result for b17 on staging.'
      : 'Both reports stay on file. The newer pass lacks a valid source, so the failure remains the current result for b17 on staging.'
    byId('purpose').textContent = brief.purpose
  }

  exercise.addEventListener('change', render)
  for (const id of ['yes', 'no']) {
    byId(id).addEventListener('click', () => {
      const goal = exercise.querySelector('input[name="goal"]:checked').value
      choices[goal] = id
      render()
    })
  }
  byId('reset').addEventListener('click', () => {
    byId('staging').checked = true
    byId('ship').checked = true
    byId('clock').selectedIndex = 0
    byId('trace').open = false
    choices.ship = choices.audit = null
    render()
  })
  render()
  exercise.hidden = false

  const table = byId('runs')
  for (const run of telosRuns) {
    const row = table.tBodies[0].insertRow()
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = run.scope
    row.append(label)
    row.insertCell().textContent = run.test
    row.insertCell().textContent = run.proposal
    row.insertCell().textContent = run.deployed ? 'Deployed' : 'Blocked'
  }
  table.hidden = false
})()
