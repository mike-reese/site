const notebook = (() => {
  const words = ['capital', 'France', 'Germany', 'Paris', 'Berlin']
  const inputs = { shared: [0, 2], alone: [2], training: [0, 1] }
  const target = words.indexOf('Paris')
  const rate = 0.3
  const initial = {
    w1: [
      [0.7704980373382568, -0.146714448928833, -1.0893946886062622],
      [0.28421562910079956, -0.5422611832618713, -0.6992977261543274],
      [0.20167341828346252, 0.4190131723880768, -0.3596287965774536],
      [-0.20167176425457, -0.29831767082214355, 0.09101824462413788],
      [-0.42833730578422546, 0.5503020882606506, -0.5355936884880066]
    ],
    w2: [
      [0.06135062128305435, -0.2831587493419647, 0.1865573227405548, -0.4459976553916931, -0.7545538544654846],
      [0.18519677221775055, 0.7282512784004211, 0.46990495920181274, 0.38742440938949585, 0.09593471139669418],
      [0.6318973898887634, -0.6452175378799438, -0.3955513536930084, -0.010439736768603325, -0.35924002528190613]
    ]
  }

  const sum = row => row.reduce((total, value) => total + value, 0)
  const dot = (a, b) => sum(a.map((value, i) => value * b[i]))
  const transpose = matrix => matrix[0].map((_, i) => matrix.map(row => row[i]))
  const multiply = (input, weights) => transpose(weights).map(column => dot(input, column))
  const outer = (left, right) => left.map(x => right.map(y => x * y))

  function forward({ w1, w2 }, indices) {
    const x = words.map((_, i) => Number(indices.includes(i)))
    const pre = multiply(x, w1)
    const hidden = pre.map(Math.tanh)
    const scores = multiply(hidden, w2)
    const exps = scores.map(Math.exp)
    const total = sum(exps)
    const probabilities = exps.map(value => value / total)
    const winner = words[probabilities.indexOf(Math.max(...probabilities))]
    return { x, pre, hidden, scores, exps, total, probabilities, winner }
  }

  function gradient() {
    const { x, hidden, probabilities } = forward(initial, inputs.training)
    const dScore = probabilities.map((value, i) => value - Number(i === target))
    const dHidden = initial.w2.map(row => dot(row, dScore))
    const dPre = dHidden.map((value, i) => value * (1 - hidden[i] ** 2))
    return { w1: outer(x, dPre), w2: outer(hidden, dScore) }
  }

  const slopes = gradient()
  const move = (weights, gradients, step) =>
    weights.map((row, i) => row.map((value, j) => value - step * gradients[i][j]))

  function replay(probe, fraction, freeze) {
    const step = rate * fraction
    const weights = {
      w1: move(initial.w1, slopes.w1, step),
      w2: move(initial.w2, slopes.w2, freeze ? 0 : step)
    }
    const before = forward(initial, inputs[probe])
    const now = forward(weights, inputs[probe])
    return { probe, fraction, freeze, weights, before, now }
  }

  return { words, inputs, target, initial, rate, slopes, forward, replay, transpose }
})()
