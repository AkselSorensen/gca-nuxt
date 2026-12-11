// Traduction automatique FR → EN des articles (DeepL). La clé vient de DEEPL_API_KEY (.env du serveur).
// Les traductions sont stockées dans product_translations et gardées en mémoire (une centaine d'articles) :
// les réponses d'API ajoutent titleEn / shortDescriptionEn / descriptionEn / installationEn, le site choisit selon la langue.
import { createHash } from 'node:crypto'
import { query } from './db'

type Tr = { title: string; shortDescription: string; description: string; installation: string }
const cache = new Map<number, Tr>()
let ready: Promise<void> | null = null

export function ensureTranslations(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS product_translations (
        product_id INTEGER PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        short_description TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        installation TEXT NOT NULL DEFAULT '',
        source_hash TEXT NOT NULL DEFAULT '',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`)
      const r = await query('SELECT product_id, title, short_description, description, installation FROM product_translations')
      for (const x of r.rows) cache.set(x.product_id, { title: x.title, shortDescription: x.short_description, description: x.description, installation: x.installation })
    })().catch((e) => { ready = null; throw e })
  }
  return ready
}

// Lecture synchrone (utilisée par les mappers de produits) : vide tant que rien n'est traduit
export function productEn(id: any): Tr | null {
  return cache.get(Number(id)) || null
}
export function enFields(id: any) {
  const t = productEn(id)
  return t ? { titleEn: t.title || null, shortDescriptionEn: t.shortDescription || null, descriptionEn: t.description || null, installationEn: t.installation || null } : {}
}

export function deeplEnabled() { return !!process.env.DEEPL_API_KEY }

async function deepl(texts: string[], html: boolean[]): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY || ''
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com'
  // Un appel par type de contenu : le mode HTML ne s'applique qu'aux champs riches
  const out: string[] = texts.map(() => '')
  for (const isHtml of [false, true]) {
    const idx = texts.map((_, i) => i).filter((i) => html[i] === isHtml && texts[i].trim())
    if (!idx.length) continue
    const res = await fetch(`https://${host}/v2/translate`, {
      method: 'POST',
      headers: { 'Authorization': `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: idx.map((i) => texts[i]), source_lang: 'FR', target_lang: 'EN-GB', ...(isHtml ? { tag_handling: 'html' } : {}) }),
    })
    if (!res.ok) throw new Error(`DeepL ${res.status} ${(await res.text()).slice(0, 120)}`)
    const data: any = await res.json()
    idx.forEach((i, k) => { out[i] = String(data.translations?.[k]?.text || '') })
  }
  return out
}

// Traduit un article (sauf si son texte n'a pas changé depuis la dernière traduction, ou si force)
export async function translateProduct(id: number, force = false): Promise<'ok' | 'skip' | 'off'> {
  if (!deeplEnabled()) return 'off'
  await ensureTranslations()
  const r = await query('SELECT title, short_description, description, installation FROM products WHERE id = $1', [id])
  const p = r.rows[0]
  if (!p) return 'skip'
  const src = [p.title || '', p.short_description || '', p.description || '', p.installation || '']
  const hash = createHash('sha1').update(src.join('\u0001')).digest('hex')
  if (!force) {
    const h = await query('SELECT source_hash FROM product_translations WHERE product_id = $1', [id])
    if (h.rows[0]?.source_hash === hash) return 'skip'
  }
  const [title, shortDescription, description, installation] = await deepl(src, [false, false, true, true])
  await query(
    `INSERT INTO product_translations (product_id, title, short_description, description, installation, source_hash, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (product_id) DO UPDATE SET title = $2, short_description = $3, description = $4, installation = $5, source_hash = $6, updated_at = NOW()`,
    [id, title, shortDescription, description, installation, hash]
  )
  cache.set(id, { title, shortDescription, description, installation })
  return 'ok'
}

// Après une modification admin : si l'article avait déjà une traduction, on la refait (sinon l'ancien texte anglais restait affiché)
export function retranslateIfExists(id: number) {
  if (!deeplEnabled() || !productEn(id)) return
  translateProduct(id)
    .then(async (s) => { if (s === 'ok') { const { purgeRouteCache } = await import('../utils/cache'); await purgeRouteCache() } })
    .catch((e) => console.error('[deepl] mise à jour de la traduction impossible :', e?.message || e))
}

// En arrière-plan après un enregistrement admin : ne bloque jamais la réponse, n'échoue jamais bruyamment
export function translateProductLater(id: number) {
  if (!deeplEnabled()) return
  translateProduct(id)
    .then(async (s) => { if (s === 'ok') { const { purgeRouteCache } = await import('../utils/cache'); await purgeRouteCache() } })
    .catch((e) => console.error('[deepl] traduction impossible :', e?.message || e))
}
