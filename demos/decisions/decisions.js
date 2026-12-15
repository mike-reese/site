(() => {
  const get = id => document.getElementById(id)
  const keep = get('keep')
  const drop = get('drop')
  const presets = document.querySelectorAll('#replay [data-keep]')
  const original = get('mine').dataset
  const steps = scoreBands[0].length
  const labels = ['Yes', 'No', 'Review']
  const bands = scoreBands[0].map((matches, index) => ({
    index, matches, others: scoreBands[1][index]
  })).filter(band => band.matches + band.others)
  const matrix = Array.from(get('matrix').querySelectorAll('td'))
  const score = value => (value / steps).toFixed(2)
  const share = (n, d) => d ? (100 * n / d).toFixed(1) + '%' : 'N/A'
  const answer = (index, yes, no) => index >= yes ? 0 : index < steps - no ? 1 : 2

  for (const band of bands) {
    const row = get('bands').tBodies[0].insertRow()
    const name = document.createElement('th')
    name.scope = 'row'
    name.textContent = score(band.index) + '–' + score(band.index + 1)
    row.append(name)
    row.insertCell().textContent = band.matches
    row.insertCell().textContent = band.others
    band.initial = answer(band.index, original.keep, original.drop)
    row.insertCell().textContent = labels[band.initial]
    band.cell = row.insertCell()
  }

  function showLimit(valueId, limitId, n, d, limit) {
    const exceeded = n * 100 > limit * d
    get(valueId).textContent = n + ' of ' + d + ' (' + share(n, d) + ')'
    get(limitId).textContent = (exceeded ? 'Over ' : 'Within ') + limit + '% limit'
    get(limitId).classList.toggle('over', exceeded)
  }

  function showScore(id, n, d) {
    const count = document.createElement('span')
    count.textContent = n + ' of ' + d
    get(id).replaceChildren(share(n, d), ' ', count)
  }

  function explain(tp, fn, fp, tn, heldYes) {
    const decisions = tp + fn + fp + tn
    if (!decisions) return 'Every case goes to review. There are no decisions to score.'
    const accuracy = 'Accuracy counts ' + (tp + tn) + ' correct answers out of ' + decisions + ' decisions.'
    const precision = tp + fp
      ? 'Precision counts ' + tp + ' matches among ' + (tp + fp) + ' Yes answers.'
      : 'I can’t calculate precision without a Yes answer.'
    const recall = tp + fn
      ? 'Recall counts ' + tp + ' matches kept out of ' + (tp + fn) + ' decided matches.'
      : 'Every match is waiting for review, so there’s no recall score.'
    const held = heldYes === 1 ? 'One match is still waiting for review.' : heldYes + ' matches are still waiting for review.'
    return [accuracy, precision, recall, heldYes && tp + fn ? held : ''].join(' ').trim()
  }

  function render() {
    const yes = keep.valueAsNumber
    const no = drop.valueAsNumber
    const recorded = keep.value === original.keep && drop.value === original.drop
    get('mode').textContent = recorded ? 'Original test' : 'Hypothetical replay'
    for (const button of presets) {
      const active = button.dataset.keep === keep.value && button.dataset.drop === drop.value
      button.setAttribute('aria-pressed', String(active))
    }
    for (const input of [keep, drop]) {
      const value = score(input.valueAsNumber)
      input.setAttribute('aria-valuetext', value)
      get(input.id + '-value').value = value
    }

    const counts = [0, 0, 0, 0, 0, 0]
    let changed = 0
    for (const band of bands) {
      const choice = answer(band.index, yes, no)
      counts[choice] += band.matches
      counts[choice + 3] += band.others
      band.cell.textContent = labels[choice]
      band.cell.parentElement.classList.toggle('changed', choice !== band.initial)
      if (choice !== band.initial) changed += band.matches + band.others
    }
    const [tp, fn, heldYes, fp, tn, heldNo] = counts
    const positives = tp + fn + heldYes
    const negatives = fp + tn + heldNo
    const total = positives + negatives
    const reviews = heldYes + heldNo
    const decided = total - reviews

    matrix.forEach((cell, i) => {
      cell.textContent = counts[i]
      cell.style.setProperty('--fill', 100 * counts[i] / (i < 3 ? positives : negatives) + '%')
    })
    get('change-count').textContent = recorded
      ? 'My original decisions, grouped by Yes score'
      : changed + ' of ' + total + ' cases would get a different decision'
    const summary = recorded
      ? 'I kept ' + tp + ' of ' + positives + ' matches. One needed review. I rejected none.'
      : 'I’d keep ' + tp + ' of ' + positives + ' matches, reject ' + (fn || 'none') +
        ' and leave ' + (heldYes || 'none') + ' for review.'
    showLimit('misses', 'miss-limit', fn, positives, 5)
    showLimit('reviews', 'review-limit', reviews, total, 30)
    const status = document.createElement('span')
    status.className = 'reader'
    status.textContent = ' Yes cutoff ' + score(yes) + ', No cutoff ' + score(no) + '. ' +
      fp + ' incorrect Yes. ' + reviews + ' for review in total. ' +
      'Rejections ' + get('miss-limit').textContent.toLowerCase() +
      '. Reviews ' + get('review-limit').textContent.toLowerCase() + '.'
    get('verdict').replaceChildren(summary, status)

    showScore('coverage', decided, total)
    showScore('direct', tp, positives)
    showScore('accuracy', tp + tn, decided)
    showScore('precision', tp, tp + fp)
    showScore('recall', tp, tp + fn)
    get('f1').textContent = share(2 * tp, 2 * tp + fp + fn)
    get('arithmetic').textContent = explain(tp, fn, fp, tn, heldYes)
    get('boundary').textContent = 'A Yes score of ' + score(yes) + ' or higher means Yes. ' +
      (yes + no === steps
        ? 'Anything lower means No.'
        : 'A Yes score of ' + score(steps - no) + ' or lower means No. The rest go to review.')
  }

  for (const [input, other] of [[keep, drop], [drop, keep]]) {
    input.addEventListener('input', () => {
      const minimum = steps - input.valueAsNumber
      if (other.valueAsNumber < minimum) other.value = minimum
      render()
    })
  }
  for (const button of presets) {
    button.addEventListener('click', () => {
      keep.value = button.dataset.keep
      drop.value = button.dataset.drop
      render()
    })
  }
  render()
  get('replay').hidden = false
})()
