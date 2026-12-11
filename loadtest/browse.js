// Test de charge GSA Store (k6) : des visiteurs anonymes qui naviguent comme de vrais clients.
// Lancé depuis GitHub (workflow « Test de charge »), jamais depuis le VPS lui-même.
// Paramètres : USERS (visiteurs simultanés au pic, défaut 100), HOLD (durée du palier, défaut 2m), BASE_URL.
import http from 'k6/http'
import { check, sleep, group } from 'k6'
import { Trend, Rate } from 'k6/metrics'

const BASE = __ENV.BASE_URL || 'https://gsa-store.fr'
const USERS = Number(__ENV.USERS || 100)
const HOLD = __ENV.HOLD || '2m'
const HALF = Math.max(1, Math.round(USERS / 2))
const THINK = Number(__ENV.THINK || 1) // 1 = rythme humain ; 0.3 = visiteurs 3x plus pressés (test de limite)
const BREAKPOINT = __ENV.MODE === 'breakpoint'

export const options = BREAKPOINT ? {
  // Test de limite : montée continue jusqu'à USERS visiteurs ; s'arrête dès que le site décroche (erreurs ou lenteur)
  scenarios: { limite: { executor: 'ramping-vus', startVUs: 0, stages: [{ duration: '8m', target: USERS }], gracefulRampDown: '10s' } },
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }],
    page_html: [{ threshold: 'p(95)<5000', abortOnFail: true, delayAbortEval: '30s' }],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'max'],
} : {
  scenarios: {
    visiteurs: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: HALF },   // montée jusqu'à la moitié
        { duration: HOLD, target: HALF },   // palier « trafic régulier »
        { duration: '1m', target: USERS },  // montée jusqu'au pic
        { duration: HOLD, target: USERS },  // palier « pic »
        { duration: '30s', target: 0 },     // fin
      ],
      gracefulRampDown: '20s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],          // moins de 2 % d'erreurs
    'page_html': ['p(95)<3000'],             // 95 % des pages en moins de 3 s
    'api_json': ['p(95)<1500'],              // 95 % des API en moins de 1,5 s
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'max'],
}

const pageHtml = new Trend('page_html', true)
const apiJson = new Trend('api_json', true)
const imgTime = new Trend('image', true)
const cacheHit = new Rate('page_cache_hit')

const HEADERS = { 'User-Agent': 'GSA-loadtest/1.0 (test de charge interne)', 'Accept-Language': 'fr-FR,fr;q=0.9' }

// Une seule fois : la liste des produits et leurs images, pour visiter de vraies fiches
export function setup() {
  const r = http.get(`${BASE}/api/products`, { headers: HEADERS })
  let items = []
  try { items = (r.json('items') || []).map((p) => ({ slug: p.slug, media: (p.media || []).map((m) => m.id).slice(0, 3) })) } catch (e) {}
  if (!items.length) throw new Error('Impossible de lire /api/products : le site répond-il ? (' + r.status + ')')
  return { items }
}

function page(path) {
  const r = http.get(BASE + path, { headers: { ...HEADERS, Accept: 'text/html' }, tags: { kind: 'page', name: path.startsWith('/product/') ? '/product/:slug' : path } })
  pageHtml.add(r.timings.duration)
  cacheHit.add(String(r.headers['X-Page-Cache'] || r.headers['x-page-cache'] || '').length > 0)
  check(r, { 'page 200': (x) => x.status === 200 })
  return r
}
function api(path, name) {
  const r = http.get(BASE + path, { headers: { ...HEADERS, Accept: 'application/json' }, tags: { kind: 'api', name: name || path } })
  apiJson.add(r.timings.duration)
  check(r, { 'api 200': (x) => x.status === 200 })
  return r
}
function img(id, w) {
  const r = http.get(`${BASE}/api/media/${id}.webp?w=${w}`, { headers: HEADERS, tags: { kind: 'image', name: '/api/media/:id.webp' } })
  imgTime.add(r.timings.duration)
  check(r, { 'image 200': (x) => x.status === 200 })
}
const pause = (a, b) => sleep((a + Math.random() * (b - a)) * THINK)

export default function (data) {
  const pick = () => data.items[Math.floor(Math.random() * data.items.length)]

  group('accueil', () => {
    page('/')
    api('/api/bootstrap')
    api('/api/me')
    api('/api/maintenance')
  })
  pause(3, 8)

  group('catalogue', () => {
    page('/catalogue')
    api('/api/products')
    api('/api/categories')
    api('/api/maintenance')
  })
  pause(3, 8)

  // 2 fiches produits avec leurs images, comme quelqu'un qui compare
  for (let i = 0; i < 2; i++) {
    const p = pick()
    group('fiche produit', () => {
      page('/product/' + p.slug)
      api('/api/products/' + p.slug, '/api/products/:slug')
      api('/api/maintenance')
      for (const id of p.media) img(id, i === 0 ? 1280 : 640)
    })
    pause(5, 12)
  }
}
