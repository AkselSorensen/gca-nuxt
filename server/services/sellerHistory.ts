// Historique des demandes vendeur : une ligne par demande, avec la preuve d'acceptation du contrat vendeur
// (date, source, IP, navigateur) et la décision de l'admin. La table est créée toute seule au premier usage
// et remplie avec les vendeurs existants (acceptation « non enregistrée » : elle n'était pas conservée avant).
import { getRequestHeader, getRequestIP } from 'h3'
import { query } from './db'

export const SELLER_TERMS = 'contrat-vendeur'

let ready: Promise<void> | null = null
export function ensureSellerHistory(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS seller_requests (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          display_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          discord_tag TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          terms_accepted BOOLEAN,
          terms_accepted_at TIMESTAMPTZ,
          terms_version TEXT,
          source TEXT NOT NULL DEFAULT 'profile',
          ip TEXT,
          user_agent TEXT,
          requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          decided_at TIMESTAMPTZ,
          decided_by_name TEXT
        )`)
      await query('CREATE INDEX IF NOT EXISTS idx_seller_requests_user ON seller_requests (user_id, requested_at DESC)')
      await query('CREATE INDEX IF NOT EXISTS idx_seller_requests_date ON seller_requests (requested_at DESC)')
      // Reprise de l'existant : les vendeurs / demandes déjà présents dans users, une seule fois
      await query(`
        INSERT INTO seller_requests (user_id, email, display_name, shop_name, description, discord_tag, status, source, requested_at)
        SELECT u.id, u.email, COALESCE(u.display_name, ''), COALESCE(u.shop_name, ''), COALESCE(u.seller_description, ''), COALESCE(u.discord_tag, ''),
               CASE WHEN u.seller_status = 'pending' THEN 'pending'
                    WHEN u.seller_status IN ('refused', 'rejected') THEN 'refused'
                    ELSE 'approved' END,
               'import', u.created_at
        FROM users u
        WHERE (u.seller_status IN ('pending', 'approved', 'refused', 'rejected') OR u.role = 'seller')
          AND NOT EXISTS (SELECT 1 FROM seller_requests r WHERE r.user_id = u.id)`)
    })().catch((e) => { ready = null; throw e })
  }
  return ready
}

export function clientInfo(event: any) {
  const ip = String(getRequestHeader(event, 'cf-connecting-ip') || getRequestIP(event, { xForwardedFor: true }) || '').slice(0, 64)
  const ua = String(getRequestHeader(event, 'user-agent') || '').slice(0, 300)
  return { ip, ua }
}

// Enregistre une nouvelle demande (et l'acceptation du contrat qui l'accompagne)
export async function logSellerRequest(event: any, userId: number, source: 'register' | 'profile', termsAccepted: boolean) {
  try {
    await ensureSellerHistory()
    const { ip, ua } = clientInfo(event)
    await query(
      `INSERT INTO seller_requests (user_id, email, display_name, shop_name, description, discord_tag, status, terms_accepted, terms_accepted_at, terms_version, source, ip, user_agent)
       SELECT u.id, u.email, COALESCE(u.display_name, ''), COALESCE(u.shop_name, ''), COALESCE(u.seller_description, ''), COALESCE(u.discord_tag, ''),
              'pending', $2, CASE WHEN $2 THEN NOW() END, CASE WHEN $2 THEN $3 END, $4, $5, $6
       FROM users u WHERE u.id = $1`,
      [userId, termsAccepted, SELLER_TERMS, source, ip, ua]
    )
  } catch (e: any) {
    console.error('[seller-history] enregistrement impossible :', e?.message || e)
  }
}

// Décision de l'admin sur la dernière demande en attente de ce vendeur
export async function decideSellerRequest(userId: number, status: 'approved' | 'refused', adminName: string) {
  try {
    await ensureSellerHistory()
    const upd = await query(
      `UPDATE seller_requests SET status = $2, decided_at = NOW(), decided_by_name = $3
       WHERE id = (SELECT id FROM seller_requests WHERE user_id = $1 AND status = 'pending' ORDER BY requested_at DESC LIMIT 1)`,
      [userId, status, adminName]
    )
    if (!upd.rowCount) {
      // Demande ancienne non reprise : on crée la ligne pour ne rien perdre
      await query(
        `INSERT INTO seller_requests (user_id, email, display_name, shop_name, description, discord_tag, status, source, requested_at, decided_at, decided_by_name)
         SELECT u.id, u.email, COALESCE(u.display_name, ''), COALESCE(u.shop_name, ''), COALESCE(u.seller_description, ''), COALESCE(u.discord_tag, ''),
                $2, 'import', u.created_at, NOW(), $3 FROM users u WHERE u.id = $1`,
        [userId, status, adminName]
      )
    }
  } catch (e: any) {
    console.error('[seller-history] décision non enregistrée :', e?.message || e)
  }
}
