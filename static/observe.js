const key = 'site-analytics'
const lifetime = 30 * 60 * 1000
const banner = document.getElementById('analytics-consent')
const preferences = document.getElementById('analytics-preferences')
const accept = document.getElementById('analytics-accept')
const decline = document.getElementById('analytics-decline')
const page = new URL(document.querySelector('meta[property="og:url"]').content).pathname
const requestOptions = {
  mode: 'same-origin', credentials: 'omit', redirect: 'error',
  referrerPolicy: 'no-referrer', cache: 'no-store',
}

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),
    b => b.toString(16).padStart(2, '0')).join('')
}

function channel() {
  if (!document.referrer) return 'unattributed'
  const referrer = new URL(document.referrer)
  if (!['https:', 'http:'].includes(referrer.protocol) || referrer.origin === location.origin) {
    return 'unattributed'
  }
  const host = referrer.hostname.replace(/\.$/, '')
  const matches = domain => host === domain || host.endsWith('.' + domain)
  if (/(^|\.)(google|yandex)\.(?:[a-z]+|(?:com|co)\.[a-z]{2})$/.test(host) ||
      ['bing.com', 'duckduckgo.com', 'search.brave.com', 'kagi.com', 'ecosia.org', 'yahoo.com', 'baidu.com'].some(matches)) {
    return 'search'
  }
  if (/(^|\.)mastodon\./.test(host) ||
      ['x.com', 'twitter.com', 't.co', 'linkedin.com', 'lnkd.in', 'news.ycombinator.com',
        'reddit.com', 'bsky.app', 'threads.net', 'youtube.com', 'youtu.be', 'github.com'].some(matches)) {
    return 'social'
  }
  return 'referral'
}

function readChoice() {
  try {
    const value = sessionStorage.getItem(key)
    if (value === null || value === 'off') return value
    const choice = JSON.parse(value)
    const remaining = choice.expiresAt - Date.now()
    if (typeof choice.visit === 'string' && /^[a-f0-9]{32}$/.test(choice.visit) &&
        ['unattributed', 'referral', 'search', 'social'].includes(choice.channel) &&
        Number.isSafeInteger(choice.expiresAt) && remaining > 0 && remaining <= lifetime) {
      return choice
    }
    sessionStorage.removeItem(key)
  } catch {}
  return null
}

async function getRelease(signal) {
  try {
    const response = await fetch('/__lifeos/release', { ...requestOptions, signal })
    if (!response.ok) return
    const { release, pdf } = await response.json()
    if (/^[a-f0-9]{64}$/.test(release) && typeof pdf === 'string') return { release, pdf }
  } catch {}
}

function observeClicks({ visit, channel, expiresAt }, signal) {
  const descriptor = getRelease(signal)

  document.addEventListener('click', async event => {
    if (!event.isTrusted || event.button !== 0) return
    if (Date.now() >= expiresAt) return restore()
    const link = event.target.closest?.('a[href]')
    if (!link) return
    const contact = link.protocol === 'mailto:' || link.hasAttribute('data-practice-contact')
    const details = await descriptor
    if (signal.aborted || !details) return
    if (!contact && (link.origin !== location.origin || link.pathname !== details.pdf)) return
    if (readChoice()?.visit !== visit) return restore()
    const kind = contact ? 'contact_click' : 'resume_click'
    const body = JSON.stringify({ consent: true, page, release: details.release, visit, channel, kind, nonce: randomId() })
    fetch('/__lifeos/observe', {
      ...requestOptions, method: 'POST', body, keepalive: true, signal,
      headers: { 'Content-Type': 'application/json', 'X-LifeOS-Site': '1' },
    }).catch(() => {})
  }, { capture: true, signal })
}

let controller
let expiry

function show(choice) {
  controller?.abort()
  clearTimeout(expiry)
  const enabled = choice && choice !== 'off'
  banner.hidden = choice !== null
  preferences.hidden = false
  preferences.textContent = enabled ? 'Turn off analytics' : 'Analytics preferences'
  if (!enabled) return
  controller = new AbortController()
  expiry = setTimeout(restore, choice.expiresAt - Date.now())
  if (location.pathname === page || location.pathname === page + 'index.html') {
    observeClicks(choice, controller.signal)
  }
}

function restore() {
  show(readChoice())
}

function choose(choice) {
  try {
    sessionStorage.setItem(key, choice === 'off' ? 'off' : JSON.stringify(choice))
  } catch {
    return show('off')
  }
  show(choice)
}

accept.addEventListener('click', event => {
  if (event.isTrusted) choose({ visit: randomId(), channel: channel(), expiresAt: Date.now() + lifetime })
})
decline.addEventListener('click', () => choose('off'))
preferences.addEventListener('click', () => {
  if (readChoice()?.visit) return choose('off')
  banner.hidden = false
  accept.focus()
})
window.addEventListener('pageshow', event => {
  if (event.persisted) restore()
})
restore()
