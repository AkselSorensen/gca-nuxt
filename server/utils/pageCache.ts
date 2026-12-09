// Cache mémoire des pages publiques rendues (HTML). Le rendu d'une page coûte 0,5 à 1 s de processeur : avec ce cache,
// les visiteurs suivants reçoivent la page en quelques millisecondes (et le serveur, déjà court de processeur, souffle).
// Règles de sécurité : jamais pour un visiteur connecté (cookie de session), jamais pour la page de maintenance,
// une entrée par langue / réglage « thème de Noël coupé », vidé à chaque modification de produit ou de réglage.
import { getRequestURL, getRequestHeader } from 'h3'

type Entry = { html: string; headers: Record<string, string>; at: number }
const store = new Map<string, Entry>()
const refreshing = new Set<string>()

export const FRESH_MS = 45_000        // servi tel quel
export const STALE_MS = 15 * 60_000   // servi aussitôt, recalculé en arrière-plan
const MAX_ENTRIES = 300

const PAGE = /^\/(?:(?:catalogue|about|prestation)|product\/[^/]+|seller\/[^/]+)?$/

export function clearPageCache() { store.clear() }

function cookieValue(cookie: string, name: string) {
  const m = cookie.match(new RegExp('(?:^|;\s*)' + name + '=([^;]*)'))
  return m ? m[1] : ''
}

// Clé de cache, ou null si cette requête ne doit jamais passer par le cache
export function pageKey(event: any): { key: string; path: string; cookie: string } | null {
  if (event.method !== 'GET') return null
  const url = getRequestURL(event)
  if (url.search) return null
  const path = url.pathname.replace(/\/+$/, '') || '/'
  if (!PAGE.test(path)) return null
  const cookie = String(getRequestHeader(event, 'cookie') || '')
  if (/(?:^|;\s*)connect\.sid=/.test(cookie)) return null // visiteur connecté (ou admin) : jamais de cache
  const locale = cookieValue(cookie, 'gsa-locale') === 'en' ? 'en' : 'fr'
  const noelOff = cookieValue(cookie, 'gsa-noel-off') === '1' ? '1' : '0'
  return { key: `${locale}|${noelOff}|${path}`, path, cookie }
}

export function getEntry(key: string) { return store.get(key) }

export function putEntry(key: string, html: string, headers: Record<string, string>) {
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string)
  store.set(key, { html, headers, at: Date.now() })
}

// Recalcule une page périmée en arrière-plan (une seule fois à la fois par page)
export function refreshInBackground(key: string, path: string, cookie: string) {
  if (refreshing.has(key)) return
  refreshing.add(key)
  const base = `http://127.0.0.1:${process.env.PORT || process.env.NITRO_PORT || 3000}`
  fetch(base + path, { headers: { cookie, 'x-page-refresh': '1' }, signal: AbortSignal.timeout(30000) })
    .then((r) => r.arrayBuffer())
    .catch(() => {})
    .finally(() => refreshing.delete(key))
}
