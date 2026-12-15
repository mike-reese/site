(() => {
  const get = id => document.getElementById(id)
  const pace = get('pace')
  const presets = document.querySelectorAll('#planner [data-pace]')
  const limit = 125
  const queued = 129
  const steps = 4
  const sustainable = Math.floor(limit / steps)

  function count(n, unit, plural = unit + 's') {
    return n + ' ' + (n === 1 ? unit : plural)
  }

  function split(starts, previous) {
    const available = limit - starts
    return {
      starts,
      earlier: Math.min(previous, available),
      excess: Math.max(previous - available, 0)
    }
  }

  function draw(id, day) {
    const bar = get(id)
    const values = [day.starts, day.earlier, day.excess]
    values.forEach((value, i) => {
      bar.children[i].style.width = value / (limit * 2) * 100 + '%'
    })
  }

  function decision(starts) {
    if (starts === 0) {
      return 'A pause buys me time to catch up. I’d still have four messages waiting at the end of Thursday.'
    }
    if (starts < sustainable) {
      const spare = count(sustainable - starts, 'more person', 'more people')
      return 'Once I clear the old queue, I could add ' + spare + ' each day and still have room for all four emails.'
    }
    if (starts === sustainable) {
      return 'This is the most I can add every day. One more person needs four slots and I have one left. I’d still pause on Thursday to catch up.'
    }
    const reduction = starts - sustainable
    return 'Once earlier groups need follow-ups, I’d have to add ' + count(reduction, 'fewer person', 'fewer people') + ' each day to keep up.'
  }

  function update() {
    const starts = Number(pace.value)
    const followUps = starts * (steps - 1)
    const today = split(starts, queued)
    const steady = split(starts, followUps)
    get('pace-value').value = starts
    presets.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.pace) === starts))
    draw('today', today)
    draw('steady', steady)
    get('delayed').textContent = today.excess + ' left waiting'
    get('allocation').textContent = starts === 0
      ? 'I’d use all ' + limit + ' slots for the ' + queued + ' messages already due.'
      : 'I’d email ' + count(starts, 'new person', 'new people') + ' and send ' + today.earlier + ' of the ' + queued + ' messages already due.'
    get('horizon').textContent = starts === 0 ? 'After the queue clears' : 'If I kept this pace'
    get('balance').classList.toggle('room', steady.excess === 0)
    get('balance').textContent = steady.excess
      ? count(steady.excess, 'slot') + ' short'
      : count(limit - starts - followUps, 'slot') + ' free'
    get('demand').textContent = count(starts, 'first email') + ' + ' + followUps + ' follow-ups = ' + (starts + followUps) + ' emails a day.'
    get('summary').textContent = get('delayed').textContent + ' on Thursday. ' + get('demand').textContent + ' ' + get('balance').textContent + '. '
    get('verdict').textContent = decision(starts)
  }

  pace.addEventListener('input', update)
  presets.forEach(button => button.addEventListener('click', () => {
    pace.value = button.dataset.pace
    update()
  }))
  update()
  get('planner').hidden = false
})()
