// Une fois au démarrage : déplace les logos de l'accueil encore stockés en base64 dans la base vers R2
// (deux d'entre eux pesaient 10 et 14 Mo et étaient relus à chaque visite). L'ancienne version est d'abord
// copiée dans admin_landing_config_backup, pour pouvoir revenir en arrière.
import { query } from '../services/db'
import { landingMetadataToR2 } from '../utils/landingAssets'

export default defineNitroPlugin(() => {
  setTimeout(async () => {
    try {
      const rows = (await query(`SELECT section_key FROM admin_landing_config c
        WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(c.metadata->'items') it WHERE it->>'image' LIKE 'data:%')`)).rows
      if (!rows.length) return
      await query(`CREATE TABLE IF NOT EXISTS admin_landing_config_backup (
        id SERIAL PRIMARY KEY, section_key TEXT NOT NULL, metadata JSONB, saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`)
      let total = 0
      for (const { section_key } of rows) {
        const cur = (await query('SELECT metadata FROM admin_landing_config WHERE section_key = $1', [section_key])).rows[0]?.metadata
        const { metadata, changed } = await landingMetadataToR2(section_key, cur)
        if (!changed) continue
        await query('INSERT INTO admin_landing_config_backup (section_key, metadata) VALUES ($1, $2)', [section_key, cur])
        await query('UPDATE admin_landing_config SET metadata = $1 WHERE section_key = $2', [metadata, section_key])
        total += changed
      }
      if (total) {
        const { purgeRouteCache } = await import('../utils/cache')
        await purgeRouteCache()
        console.log(`[logos] ${total} logo(s) déplacé(s) de la base vers R2 (ancienne version dans admin_landing_config_backup)`)
      }
    } catch (e: any) { console.warn('[logos] migration vers R2 ignorée :', e?.message || e) }
  }, 15000)
})
