// Charge les traductions anglaises au démarrage, puis traduit (DeepL) les articles pas encore traduits ou modifiés.
import { ensureTranslations, deeplEnabled, translateProduct } from '../services/productI18n'
import { query } from '../services/db'

export default defineNitroPlugin(() => {
  ensureTranslations().catch((e) => console.error('[i18n] chargement impossible :', e?.message || e))
  if (!deeplEnabled()) return
  setTimeout(async () => {
    try {
      await ensureTranslations()
      const ids = (await query('SELECT id FROM products ORDER BY id')).rows
      let n = 0
      for (const r of ids) {
        try { if ((await translateProduct(r.id)) === 'ok') n++ } catch (e: any) { console.error('[deepl]', r.id, e?.message || e); break }
      }
      if (n) { const { purgeRouteCache } = await import('../utils/cache'); await purgeRouteCache(); console.log(`[deepl] ${n} article(s) traduit(s) en anglais`) }
    } catch (e: any) { console.error('[deepl] rattrapage impossible :', e?.message || e) }
  }, 20000)
})
