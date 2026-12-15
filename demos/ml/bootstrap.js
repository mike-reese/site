function pageGenerator(random, size) {
  const { asUintN } = BigInt
  const { floor } = Math
  const toNumber = Number
  let [state, increment] = random.map(BigInt)
  const multiplier = 47026247687942121848144207491837523525n
  const range = 2 ** 32
  const threshold = range % size
  let buffered = -1

  function uint32() {
    if (buffered !== -1) {
      const value = buffered
      buffered = -1
      return value
    }
    state = asUintN(128, state * multiplier + increment)
    const word = asUintN(64, (state >> 64n) ^ state)
    const shift = state >> 122n
    const rotated = asUintN(64, (word >> shift) | (word << (64n - shift)))
    buffered = toNumber(rotated >> 32n)
    return toNumber(asUintN(32, rotated))
  }

  return () => {
    let product
    do product = uint32() * size
    while ((product >>> 0) < threshold)
    return floor(product / range)
  }
}

function feverBootstrap({ pages, random, draws, extent, claims }) {
  const n = pages.length
  const cache = random.map(state => ({ pick: pageGenerator(state, n), samples: [] }))

  function score(weights) {
    const totals = new Uint32Array(pages[0].length)
    for (let i = 0; i < n; i++) {
      if (!weights[i]) continue
      const row = pages[i]
      for (let col = 0; col < totals.length; col++) totals[col] += row[col] * weights[i]
    }

    function macroF1(start) {
      let f1 = 0
      for (let col = start; col < start + 6; col += 2) {
        if (totals[col + 1]) f1 += 2 * totals[col] / totals[col + 1]
      }
      return f1 / 3
    }

    const scores = { all: { network: 0, logistic: 0, gap: 0 } }
    for (let seed = 0; seed < random.length; seed++) {
      const network = macroF1(1 + 12 * seed)
      const logistic = macroF1(7 + 12 * seed)
      scores[seed] = { network, logistic, gap: network - logistic }
      for (const key of ['network', 'logistic', 'gap']) scores.all[key] += scores[seed][key]
    }
    for (const key of ['network', 'logistic', 'gap']) scores.all[key] /= random.length
    return { weights, scores, total: totals[0] }
  }

  const original = score(new Uint16Array(n).fill(1))

  function sample(seed, count = draws) {
    const { samples, pick } = cache[seed]
    const end = Math.min(draws, samples.length + count)
    while (samples.length < end) {
      const weights = new Uint16Array(n)
      for (let i = 0; i < n; i++) weights[pick()]++
      samples.push(score(weights))
    }
    return samples
  }

  function prepare() {
    const seed = cache.findIndex(entry => entry.samples.length < draws)
    if (seed < 0) return false
    sample(seed, 25)
    return true
  }

  function compare(run) {
    const samples = sample(run === 'all' ? 0 : Number(run))
    const gaps = samples.map(draw => draw.scores[run].gap)
    const sorted = [...gaps].sort((a, b) => a - b)
    const quantile = p => {
      const index = (sorted.length - 1) * p
      const first = Math.floor(index)
      return sorted[first] + (index - first) * (sorted[first + 1] - sorted[first])
    }
    const bins = new Array(claims[run].bins.length).fill(0)
    for (const gap of gaps) {
      const position = (gap - extent[0]) / (extent[1] - extent[0])
      bins[Math.floor(position * bins.length)]++
    }

    function inspect(index) {
      const { weights, total, scores } = samples[index]
      let distinct = 0
      let size = 0
      let times = 0
      for (let i = 0; i < n; i++) {
        if (weights[i] > 0) distinct++
        if (weights[i] < 2) continue
        if (pages[i][0] * weights[i] > size * times) {
          size = pages[i][0]
          times = weights[i]
        }
      }
      return { distinct, size, times, total, ...scores[run] }
    }

    return {
      original: original.scores[run],
      claim: claims[run],
      page: { low: quantile(0.025), high: quantile(0.975), bins },
      best: gaps.indexOf(sorted.at(-1)),
      wins: gaps.filter(gap => gap > 0).length,
      inspect
    }
  }

  return { compare, prepare, pages: n, claims: original.total }
}
