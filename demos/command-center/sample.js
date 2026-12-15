const sampleAccounts = [
  {
    name: 'Paper Kite',
    contact: 'Developer',
    events: [
      { day: 3, kind: 'identified', text: 'Building a code reviewer that runs overnight.' },
      { day: 7, kind: 'attempt', channel: 'Email', text: 'Asked how often the reviewer gets stuck.' },
      { day: 9, kind: 'attempt', channel: 'Email', text: 'Offered to compare a run on our API.' },
      { day: 11, kind: 'review', channel: 'LinkedIn', text: 'Saw your email. Our last run failed six hours in. Can we try that one?' }
    ]
  },
  {
    name: 'Tin Grove',
    contact: 'Team lead',
    events: [
      { day: 2, kind: 'identified', text: 'Runs large test suites after every merge.' },
      { day: 5, kind: 'attempt', channel: 'Email', text: 'Asked how long a full run takes.' },
      { day: 8, kind: 'attempt', channel: 'LinkedIn', text: 'Sent a connection request with a note about test runs.' },
      { day: 10, kind: 'review', channel: 'LinkedIn', text: 'Your invitation was accepted. You can now send a direct message.' }
    ]
  },
  {
    name: 'Ochre Desk',
    contact: 'Research lead',
    events: [
      { day: 0, kind: 'identified', text: 'Testing models for literature reviews.' },
      { day: 1, kind: 'attempt', channel: 'Email', text: 'Asked where the model loses track of references.' },
      { day: 2, kind: 'reply', channel: 'Email', text: 'The citations break after a few dozen papers.' },
      { day: 4, kind: 'qualified', text: 'Agreed to compare open models on a long review.' },
      { day: 9, kind: 'offer', channel: 'Email', text: 'I can put trial credits on the account if you want to try it.' }
    ]
  },
  {
    name: 'Violet Switch',
    contact: 'Platform lead',
    events: [
      { day: 1, kind: 'identified', text: 'Runs nightly migrations.' },
      { day: 7, kind: 'attempt', channel: 'Email', text: 'Asked about the last failed migration.' },
      { day: 8, kind: 'attempt', channel: 'LinkedIn', text: 'Shared a migration example.' },
      { day: 10, kind: 'reply', channel: 'Email', text: 'I got the example. Can we compare the number of retries?' },
      { day: 11, kind: 'reply', channel: 'Email', text: 'I can bring a failed run to the call.' }
    ]
  },
  {
    name: 'Copper Orchard',
    contact: 'Engineer',
    events: [
      { day: 2, kind: 'identified', text: 'Two people own the release checks.' },
      { day: 7, kind: 'attempt', channel: 'Email', text: 'Asked how the new release checks are going.' },
      { day: 8, kind: 'attempt', channel: 'Email', person: 'Manager', text: 'Asked about their budget for retries.' },
      { day: 8, kind: 'automatic', channel: 'Email', person: 'Manager', text: 'This inbox processes requests in order of arrival.' }
    ]
  },
  {
    name: 'Lime Circuit',
    contact: 'Founder',
    events: [
      { day: 2, kind: 'identified', text: 'Trying to reduce the cost of a long planning job.' },
      { day: 3, kind: 'attempt', channel: 'LinkedIn', text: 'Asked whether most of the cost comes from retries.' },
      { day: 7, kind: 'attempt', channel: 'Email', text: 'Sent an example of how to measure the retries.' },
      { day: 10, kind: 'reply', channel: 'Email', text: 'Yes. We start over each time the plan drifts.' },
      { day: 11, kind: 'qualified', text: 'Willing to try an open model on a long planning job.' }
    ]
  },
  {
    name: 'Chalk Atlas',
    contact: 'Data lead',
    events: [
      { day: 0, kind: 'identified', text: 'Building a spreadsheet assistant.' },
      { day: 2, kind: 'attempt', channel: 'Email', text: 'Asked about long chains of edits.' },
      { day: 4, kind: 'reply', channel: 'LinkedIn', text: 'The agent forgets previous edits after an hour.' },
      { day: 7, kind: 'qualified', text: 'Can use an open model for an hour of spreadsheet edits.' },
      { day: 9, kind: 'offer', channel: 'Email', text: 'Offered a trial for the spreadsheet task.' },
      { day: 11, kind: 'issued', channel: 'Email', text: 'The trial credits are on your account now.' }
    ]
  },
  {
    name: 'Birch Loom',
    contact: 'Designer',
    events: [
      { day: 7, kind: 'identified', text: 'Generates design variants overnight.' },
      { day: 8, kind: 'attempt', channel: 'LinkedIn', text: 'Asked what happens when a design changes halfway through.' }
    ]
  },
  {
    name: 'Dune Ledger',
    contact: 'Founder',
    events: [
      { day: 0, kind: 'identified', text: 'Uses an agent for expense reports.' },
      { day: 1, kind: 'attempt', channel: 'Email', text: 'Asked whether the reports need manual review.' },
      { day: 4, kind: 'attempt', channel: 'Email', text: 'Shared an example reconciliation.' },
      { day: 8, kind: 'attempt', channel: 'Email', text: 'Asked if they needed help running the example.' }
    ]
  },
  {
    name: 'Flint Harbor',
    contact: 'Data lead',
    events: [
      { day: 8, kind: 'identified', text: 'Considering a new model for checking reports.' }
    ]
  },
  {
    name: 'Quartz Nest',
    contact: 'Founder',
    events: [
      { day: 3, kind: 'identified', text: 'Looking at open models for a coding assistant.' }
    ]
  },
  {
    name: 'Velvet Grid',
    contact: 'Developer',
    events: [
      { day: 9, kind: 'received', channel: 'Email', text: 'Can I run the same coding task with two models?' }
    ]
  },
  {
    name: 'Clay Harbor',
    contact: 'Test lead',
    events: [
      { day: 11, kind: 'received', channel: 'LinkedIn', text: 'Do you have any results on big test suites?' }
    ]
  },
  {
    name: 'Linen Index',
    contact: 'Team lead',
    events: [
      { day: 5, kind: 'received', channel: 'Email', text: 'How would we try your model on a code review?' },
      { day: 7, kind: 'answer', channel: 'Email', text: 'Sent setup notes and asked about their toughest review.' }
    ]
  },
  {
    name: 'Glass Trellis',
    contact: 'Researcher',
    events: [
      { day: 2, kind: 'received', channel: 'LinkedIn', text: 'Can the model reason across an entire library?' },
      { day: 3, kind: 'answer', channel: 'LinkedIn', text: 'Asked for a concrete research question.' },
      { day: 9, kind: 'reply', channel: 'Email', text: 'Could it check which references conflict?' }
    ]
  },
  {
    name: 'Plum Signal',
    contact: 'Engineer',
    events: [
      { day: 1, kind: 'received', channel: 'Email', text: 'Could we try a longer integration test?' },
      { day: 2, kind: 'answer', channel: 'Email', text: 'Asked what tends to fail first.' },
      { day: 3, kind: 'reply', channel: 'Email', text: 'The agent starts repeating its own work.' },
      { day: 4, kind: 'qualified', text: 'Can try open models on a long integration test.' },
      { day: 5, kind: 'offer', channel: 'Email', text: 'Offered trial credits for the test.' },
      { day: 6, kind: 'issued', channel: 'Email', text: 'The trial credits are available in your account.' }
    ]
  }
]
