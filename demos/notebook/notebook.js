(() => {
  const { words, inputs, target, initial, rate, slopes, replay, transpose } = notebook
  const root = document.getElementById('notebook')
  const get = id => document.getElementById(id)
  const text = (id, value) => { get(id).textContent = value }
  const selected = name => root.querySelector('input[name="' + name + '"]:checked')?.value
  const number = (x, places = 4) => (Math.abs(x) < 0.5 * 10 ** -places ? 0 : x).toFixed(places).replace('-', '−')
  const percent = (p, places = 2) => number(100 * p, places) + '%'
  const probeName = probe => inputs[probe].map(index => words[index]).join(' ')
  let trained = false

  function makeGraph() {
    get('input-values').innerHTML = words.map(word =>
      '<div class="input-node"><span>' + word + '</span><span class="digit"></span></div>'
    ).join('')
    get('hidden-values').innerHTML = initial.w2.map((_, i) =>
      '<div class="hidden-node"><span>h' + i + '</span><span class="digit"></span></div>'
    ).join('')
    get('output-values').innerHTML = words.map((word, i) =>
      '<div class="out-node' + (i === target ? ' target' : '') + '">' +
      '<span class="word"><span>' + word + '</span><span class="digit"></span></span>' +
      '<span class="bar" aria-hidden="true"><span class="fill"></span><span class="tick"></span></span>' +
      '<span class="probability"></span></div>'
    ).join('')

    for (let i = 0; i < words.length; i++) {
      for (let j = 0; j < initial.w2.length; j++) {
        const edge = (id, left, right) => {
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('d', 'M0 ' + left + ' C40 ' + left + ' 60 ' + right + ' 100 ' + right)
          path.setAttribute('vector-effect', 'non-scaling-stroke')
          if (id === 'second-layer' && i === target) path.classList.add('target')
          get(id).append(path)
        }
        const wordY = 300 * (i + 0.5) / words.length
        const hiddenY = 300 * (j + 0.5) / initial.w2.length
        edge('first-layer', wordY, hiddenY)
        edge('second-layer', hiddenY, wordY)
      }
    }
  }

  function graph({ weights, before, now, fraction, freeze }) {
    get('input-values').childNodes.forEach((row, i) => {
      row.classList.toggle('on', Boolean(now.x[i]))
      row.lastElementChild.textContent = now.x[i]
    })
    get('hidden-values').childNodes.forEach((row, j) => {
      row.classList.toggle('moved', now.hidden[j] !== before.hidden[j])
      row.lastElementChild.textContent = number(now.hidden[j])
    })
    get('output-values').childNodes.forEach((row, i) => {
      row.querySelector('.digit').textContent = number(now.scores[i])
      row.querySelector('.probability').textContent = percent(now.probabilities[i], freeze ? 3 : 2)
      row.classList.toggle('leading', now.winner === words[i])
      row.style.setProperty('--width', percent(now.probabilities[i] / 0.4, 4))
      row.style.setProperty('--start', percent(before.probabilities[i] / 0.4, 4))
    })
    get('output-values').classList.toggle('compare', fraction > 0)

    words.forEach((_, i) => {
      initial.w2.forEach((_, j) => {
        const k = i * initial.w2.length + j
        const left = get('first-layer').children[k]
        const right = get('second-layer').children[k]
        left.classList.toggle('active', Boolean(now.x[i]))
        left.classList.toggle('moved', Boolean(now.x[i]) && weights.w1[i][j] !== initial.w1[i][j])
        right.classList.toggle('moved', weights.w2[j][i] !== initial.w2[j][i])
      })
    })
    const key = !fraction
      ? 'A 1 marks a word in the input. Each line is a weight. The darker output lines lead to Paris.'
      : (now.probabilities[target] === before.probabilities[target]
        ? 'No weight used by this input changed.'
        : 'Thick red lines mark changed weights in use.') + ' Each tick marks the original chance.'
    text('key', key + ' Bars run from 0% to 40%.')
  }

  function explain({ before, now, probe, fraction, freeze }) {
    const places = freeze ? 3 : 2
    const start = percent(before.probabilities[target], places)
    const current = percent(now.probabilities[target], places)
    const changed = before.probabilities[target] !== now.probabilities[target]
    const result = changed ? 'rises from ' + start + ' to ' + current
      : fraction ? 'stays at ' + current : 'starts at ' + start
    text('chance', 'For “' + probeName(probe) + '” the chance of “Paris” ' + result + '.')
    let reason
    if (!fraction) {
      reason = '“' + now.winner + '” has the highest score. The three hidden values turn the input into five word scores.'
    } else if (probe === 'alone') {
      reason = freeze
        ? 'The Germany input weights never moved. With the output weights fixed too, every score stays the same.'
        : 'All three hidden values stayed the same. Only the shared output weights could change the scores.'
    } else if (probe === 'shared') {
      reason = freeze
        ? 'The change comes entirely from the input weights for “capital.”'
        : '“' + now.winner + '” still wins. Both the hidden values and the output weights changed.'
    } else {
      reason = 'This is the training example. Both input words use updated weights. “' + now.winner + '” still wins.'
    }
    text('reason', reason)
    let suggestion
    if (!fraction) suggestion = 'Move the slider to apply part or all of the same step.'
    else if (probe === 'shared') suggestion = 'Try Germany alone. What happens when the two inputs share no words?'
    else if (probe === 'alone') suggestion = freeze
      ? 'Let the output weights move again and watch the three hidden values.'
      : 'Hold the output weights fixed. Can you make the change disappear?'
    else suggestion = 'Switch back to capital Germany to test a different input with one shared word.'
    text('suggestion', suggestion)
  }

  function arithmetic({ now, probe, weights, freeze }) {
    const parts = inputs[probe].map(i => number(weights.w1[i][0]))
    const first = parts.length > 1
      ? 'For “' + probeName(probe) + ',” the first hidden unit adds ' + parts.join(' and ') + '.'
      : 'For “Germany” alone, the first hidden unit gets just one number, ' + parts[0] + '.'
    text('arithmetic', first + ' Applying tanh gives ' + number(now.hidden[0]) +
      '. Multiply each hidden value by its weight for Paris, then add the three results.')
    get('terms').innerHTML = now.hidden.map((value, j) => {
      const weight = weights.w2[j][target]
      return '<tr><th scope="row">h' + j + '</th><td>' + number(value) + '</td><td>' +
        number(weight) + '</td><td>' + number(value * weight) + '</td></tr>'
    }).join('')
    text('score', number(now.scores[target]))
    get('softmax').innerHTML = 'e<sup>' + number(now.scores[target]) + '</sup> ÷ ' +
      number(now.total) + ' ≈ <strong>' + percent(now.probabilities[target], freeze ? 3 : 2) + '</strong>'
  }

  function tables({ weights, fraction, freeze }) {
    const view = selected('view')
    let count = 0
    function table(id, original, current) {
      get(id).querySelector('tbody').innerHTML = words.map((word, i) => {
        const cells = current[i].map((value, j) => {
          const start = original[i][j]
          const moved = start !== value
          if (moved) count++
          const displayed = view === 'delta' ? value - start : view === 'original' ? start : value
          return '<td' + (moved && view !== 'original' ? ' class="moved"' : '') + '>' +
            number(displayed) + '</td>'
        })
        return '<tr><th scope="row">' + word + '</th>' + cells.join('') + '</tr>'
      }).join('')
    }
    table('w1', initial.w1, weights.w1)
    table('w2', transpose(initial.w2), transpose(weights.w2))
    text('weight-note', (view === 'original' ? 'The original weights appear above.'
      : count + ' of 30 weights changed.') + ' All calculations use unrounded values.')
    const step = freeze ? 0 : rate * fraction
    text('update', 'h0 → Paris   ' + number(initial.w2[0][target]) + ' − ' + number(step, 2) +
      ' × (' + number(slopes.w2[0][target]) + ') ≈ ' + number(weights.w2[0][target]))
  }

  function render() {
    const fraction = trained ? Number(get('step').value) / 100 : 0
    const state = replay(selected('probe'), fraction, get('freeze').checked)
    text('step-value', percent(fraction, 0))
    get('step').setAttribute('aria-valuetext', percent(fraction, 0) + ' of one training step')
    graph(state)
    explain(state)
    arithmetic(state)
    tables(state)
  }

  function reset() {
    trained = false
    for (const input of root.querySelectorAll('input')) {
      if (input.type === 'range') input.value = input.defaultValue
      else input.checked = input.defaultChecked
    }
    get('explore').hidden = true
    get('controls').hidden = true
    get('prediction').hidden = false
    get('weights').open = false
    render()
  }

  get('train').addEventListener('click', () => {
    trained = true
    const guess = selected('guess')
    const feedback = {
      words: 'The words stay the same.',
      hidden: 'You called it.',
      scores: 'The scores move, but the hidden values move first.',
      none: 'The winner stays the same, but its score changes.'
    }
    text('verdict', 'For “capital Germany” the hidden values changed first.')
    text('answer', (guess ? feedback[guess] + ' ' : '') +
      'Both “capital France” and “capital Germany” use the input weights for “capital.”')
    get('prediction').hidden = true
    get('explore').hidden = false
    get('controls').hidden = false
    render()
    get('verdict').focus()
  })
  get('reset').addEventListener('click', () => {
    reset()
    get('guess-words').focus()
  })
  for (const input of root.querySelectorAll('input:not([name="guess"])')) {
    input.addEventListener(input.type === 'range' ? 'input' : 'change', render)
  }
  makeGraph()
  const original = replay('alone', 1, false)
  text('printed-result', 'After the full training step, the chance of “Paris” for “Germany” alone rose from ' +
    percent(original.before.probabilities[target]) + ' to ' + percent(original.now.probabilities[target]) +
    '. All three hidden values stayed the same. The shared output weights carried the change.')
  reset()
  root.hidden = false
})()
