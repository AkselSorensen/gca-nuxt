// Range dans le cache les pages publiques rendues avec succès (voir middleware/page-cache.ts).
import { putEntry } from '../utils/pageCache'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response: any, { event }: any) => {
    const key = event?.context?.pageCacheKey
    if (!key || response.statusCode !== 200 || typeof response.body !== 'string') return
    // La page de maintenance n'est jamais rangée (elle dépend du moment et de l'admin connecté)
    if (response.body.includes('class="maintenance-screen"')) return
    const headers: Record<string, string> = {}
    for (const [name, value] of Object.entries(response.headers || {})) {
      const n = name.toLowerCase()
      if (n === 'content-type') headers[n] = String(value)
      // Un cookie autre que la langue / le thème : on ne range pas
      if (n === 'set-cookie') {
        const all = ([] as any[]).concat(value).map(String)
        if (all.some((c) => !/^(gsa-locale|gsa-noel-off)=/.test(c))) return
      }
    }
    if (!headers['content-type']) headers['content-type'] = 'text/html; charset=utf-8'
    putEntry(key, response.body, headers)
  })
})
