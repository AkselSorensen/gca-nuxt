// Sert les pages publiques depuis le cache mémoire quand c'est possible (voir utils/pageCache.ts).
import { defineEventHandler, getRequestHeader, setResponseHeaders } from 'h3'
import { pageKey, getEntry, refreshInBackground, FRESH_MS, STALE_MS } from '../utils/pageCache'

export default defineEventHandler((event) => {
  const k = pageKey(event)
  if (!k) return
  // Recalcul demandé par le serveur lui-même : on rend la page et on la range, sans la lire dans le cache
  if (getRequestHeader(event, 'x-page-refresh')) { event.context.pageCacheKey = k.key; return }
  const hit = getEntry(k.key)
  const age = hit ? Date.now() - hit.at : Infinity
  if (hit && age < STALE_MS) {
    if (age >= FRESH_MS) refreshInBackground(k.key, k.path, k.cookie)
    setResponseHeaders(event, { ...hit.headers, 'x-page-cache': age < FRESH_MS ? 'HIT' : 'STALE' })
    return hit.html
  }
  event.context.pageCacheKey = k.key
})
