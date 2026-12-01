// Charge en mémoire les traductions anglaises déjà enregistrées (la traduction se fait à la demande, bouton « Traduire »).
import { ensureTranslations } from '../services/productI18n'

export default defineNitroPlugin(() => {
  ensureTranslations().catch((e) => console.error('[i18n] chargement impossible :', e?.message || e))
})
