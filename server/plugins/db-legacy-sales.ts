// Ventes réalisées par un vendeur avant son arrivée sur GSA : simple compteur affiché sur son profil
// (users.legacy_sales). Ce ne sont pas des commandes : elles n'entrent ni dans les revenus, ni dans les factures.
import { query } from '../services/db'

export default defineNitroPlugin(() => {
  query('ALTER TABLE users ADD COLUMN IF NOT EXISTS legacy_sales INTEGER NOT NULL DEFAULT 0').catch((e: any) => console.warn('[legacy_sales] colonne non créée :', e?.message || e))
})
