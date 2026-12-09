// POST /api/products/:slug/translate - traduit UN article en anglais avec DeepL, à la demande du visiteur (bouton « Traduire »).
// La traduction est gardée en base : le bouton ne sert qu'une fois par article (et il se redéclenche si le texte a changé).
import { defineEventHandler, getRouterParam, createError, getRequestHeader, getRequestIP } from 'h3'
import { query } from '../../../services/db'
import { translateProduct, deeplEnabled, enFields } from '../../../services/productI18n'
import { clearMemo } from '../../../utils/memo'
import { clearPageCache } from '../../../utils/pageCache'

// Limites pour protéger le quota DeepL gratuit : 6 traductions par visiteur et par heure, 60 au total
const perIp = new Map<string, { n: number; at: number }>()
let globalN = 0
let globalAt = Date.now()

export default defineEventHandler(async (event) => {
  if (!deeplEnabled()) throw createError({ statusCode: 503, statusMessage: 'Translation unavailable' })
  const slug = getRouterParam(event, 'slug') || ''
  const r = await query('SELECT id FROM products WHERE slug = $1 AND is_hidden = FALSE', [slug])
  const id = r.rows[0]?.id
  if (!id) throw createError({ statusCode: 404, statusMessage: 'Product not found' })

  const now = Date.now()
  if (now - globalAt > 3_600_000) { globalAt = now; globalN = 0; perIp.clear() }
  const ip = String(getRequestHeader(event, 'cf-connecting-ip') || getRequestIP(event, { xForwardedFor: true }) || 'x')
  const mine = perIp.get(ip) || { n: 0, at: now }
  // Un article déjà traduit à jour ne coûte rien : on ne compte que les vrais appels DeepL
  try {
    if (mine.n >= 6 || globalN >= 60) throw createError({ statusCode: 429, statusMessage: 'Too many translations, try again later' })
    const status = await translateProduct(id)
    if (status === 'ok') { mine.n++; globalN++; perIp.set(ip, mine); clearMemo(); clearPageCache() }
    return { ok: true, status, ...enFields(id) }
  } catch (e: any) {
    if (e?.statusCode) throw e
    console.error('[deepl] traduction à la demande impossible :', e?.message || e)
    throw createError({ statusCode: 502, statusMessage: 'Translation failed' })
  }
})
