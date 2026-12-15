(() => {
  const byId = id => document.getElementById(id)
  const write = (id, text) => { byId(id).textContent = text }
  const count = n => n.toLocaleString('en-US')
  const gap = (n, digits = 4) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(digits)
  const [min, max] = feverData.extent
  const position = n => (100 * (n - min) / (max - min)) + '%'
  const total = feverData.draws
  const experiment = feverBootstrap(feverData)
  const runs = byId('runs')
  const draw = byId('draw')
  const selectedRun = () => runs.querySelector('input:checked').value
  let result

  function plot(kind, { low, high, bins }, peak) {
    write(kind + '-interval', gap(low) + ' to ' + gap(high))
    const band = byId(kind + '-band')
    band.style.left = position(low)
    band.style.width = 100 * (high - low) / (max - min) + '%'

    const namespace = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(namespace, 'svg')
    svg.setAttribute('viewBox', '0 0 ' + bins.length + ' ' + peak)
    svg.setAttribute('preserveAspectRatio', 'none')
    const curve = document.createElementNS(namespace, 'path')
    const steps = bins.map((value, i) => 'V' + (peak - value) + 'H' + (i + 1)).join('')
    curve.setAttribute('d', 'M0 ' + peak + steps + 'V' + peak + 'Z')
    svg.append(curve)
    byId(kind + '-bars').replaceChildren(svg)
  }

  function showDraw() {
    const i = Number(draw.value) - 1
    const sample = result.inspect(i)
    const digits = Math.abs(sample.gap) < 0.0001 ? 5 : 4
    const number = count(i + 1)
    const label = 'Draw ' + number
    const direction = sample.gap > 0 ? 'leads' : 'trails'
    const times = sample.times === 2 ? 'twice' : sample.times + ' times'
    const run = selectedRun() === 'all' ? 'Mean of three seeds' : 'Seed ' + selectedRun()
    const scope = selectedRun() === 'all' ? 'Averaging all three runs' : 'On seed ' + selectedRun()
    const example = i === result.best ? 'On its best draw (' + number + ')' : 'On draw ' + number
    write('draw-id', number)
    draw.setAttribute('aria-valuetext', number + ' of ' + count(total))
    write('next-draw', i === total - 1 ? 'First draw' : 'Next draw')
    byId('marker').style.left = position(sample.gap)
    write('outcome', scope + ', the network wins ' + count(result.wins) + ' of ' + count(total) + ' draws. ' + example + ', it ' + direction + ' by ' + Math.abs(sample.gap).toFixed(digits) + '.')
    write('composition', 'This sample has ' + count(sample.distinct) + ' distinct pages and ' + count(sample.total) + ' claims. One page with ' + sample.size + ' claims came up ' + times + ', so it contributed ' + count(sample.size * sample.times) + ' claims.')
    write('score-caption', run + ', full test set compared with ' + label.toLowerCase())
    write('selected-draw', label)
    write('draw-network', sample.network.toFixed(digits))
    write('draw-logistic', sample.logistic.toFixed(digits))
    write('draw-gap', gap(sample.gap, digits))
  }

  function showRun() {
    result = experiment.compare(selectedRun())
    const { original, claim, page } = result
    const width = (page.high - page.low) / (claim.high - claim.low)
    const peak = Math.max(...claim.bins, ...page.bins)
    write('lead', 'Logistic regression leads by ' + Math.abs(original.gap).toFixed(4) + ' macro F1')
    write('effect', 'When I draw whole pages, the 95% interval gets ' + Math.round((width - 1) * 100) + '% wider. Both intervals still favor logistic regression.')
    write('network', original.network.toFixed(4))
    write('logistic', original.logistic.toFixed(4))
    write('gap', gap(original.gap))
    plot('page', page, peak)
    plot('claim', claim, peak)
    showDraw()
  }

  write('setup', 'The test set had ' + count(experiment.claims) + ' claims from ' + count(experiment.pages) + ' pages. Claims from one page can share evidence. I tried sampling them separately and keeping each page together.')
  write('key', 'Each row replays the same ' + count(total) + ' samples every time. Taller bars mean more samples landed there. The line underneath marks the middle 95%. The vertical blue line shows the draw you pick below.')
  write('drawing', 'I pick ' + count(experiment.pages) + ' pages at random. After each pick I put the page back, so some pages come up several times. Both models get exactly the same sample.')
  byId('comparison').style.setProperty('--tie', position(0))
  for (const value of [-0.06, -0.04, -0.02, 0]) {
    const tick = document.createElement('span')
    tick.style.left = position(value)
    tick.textContent = value ? value.toFixed(2).replace('-', '−') : '0 (tie)'
    byId('axis').append(tick)
  }
  draw.max = total
  draw.value = 1
  draw.addEventListener('input', showDraw)
  byId('next-draw').addEventListener('click', () => {
    draw.value = Number(draw.value) % total + 1
    showDraw()
  })
  byId('best').addEventListener('click', () => {
    draw.value = result.best + 1
    showDraw()
  })
  runs.addEventListener('change', showRun)
  showRun()
  byId('replay').hidden = false
  if (window.requestIdleCallback) {
    const prepare = deadline => {
      while (deadline.timeRemaining() > 6) {
        if (!experiment.prepare()) return
      }
      window.requestIdleCallback(prepare)
    }
    window.requestIdleCallback(prepare)
  }
})()
