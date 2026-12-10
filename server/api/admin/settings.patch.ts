// PATCH /api/admin/settings - mode maintenance (réplique du monolithe)
import { defineEventHandler, readBody, createError } from 'h3'
import { requireAdmin } from '../../utils/auth'
import { query } from '../../services/db'
import { clearPageCache } from '../../utils/pageCache'
import { clearMemo } from '../../utils/memo'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody(event)
  const { maintenanceMode, maintenanceMessage, themeNoel, launchAt } = body || {}
  if (maintenanceMode === undefined && maintenanceMessage === undefined && themeNoel === undefined && launchAt === undefined) throw createError({ statusCode: 400, statusMessage: 'A maintenance setting is required' })
  if (maintenanceMessage !== undefined && typeof maintenanceMessage !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'maintenanceMessage must be a string' })
  }

  try {
    if (maintenanceMode !== undefined) {
      await query(
        `INSERT INTO settings (key, value) VALUES ('maintenance_mode', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [maintenanceMode ? 'true' : 'false']
      )
    }
    // Compte à rebours de réouverture : date ISO (dans le futur) ou '' pour l'arrêter
    if (launchAt !== undefined) {
      if (launchAt === '' || launchAt === null) {
        await query("DELETE FROM settings WHERE key IN ('launch_at', 'launch_from')")
      } else {
        const at = Date.parse(String(launchAt))
        if (!Number.isFinite(at)) throw createError({ statusCode: 400, statusMessage: 'launchAt must be a valid date' })
        const iso = new Date(at).toISOString()
        const prev = await query("SELECT value FROM settings WHERE key = 'launch_at'")
        await query(`INSERT INTO settings (key, value) VALUES ('launch_at', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [iso])
        // Début du décompte (barre de progression) : repart de maintenant quand la date change
        if (prev.rows[0]?.value !== iso) {
          await query(`INSERT INTO settings (key, value) VALUES ('launch_from', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [new Date().toISOString()])
        }
      }
    }
    if (themeNoel !== undefined) {
      if (!['auto', 'on', 'off'].includes(themeNoel)) throw createError({ statusCode: 400, statusMessage: 'themeNoel must be auto, on or off' })
      await query(
        `INSERT INTO settings (key, value) VALUES ('theme_noel', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [themeNoel]
      )
    }
    if (maintenanceMessage !== undefined) {
      await query(
        `INSERT INTO settings (key, value) VALUES ('maintenance_message', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [maintenanceMessage.slice(0, 300)]
      )
    }
    clearMemo() // statut de maintenance mis en mémoire 5 s
    clearPageCache() // maintenance, thème, compte à rebours : les pages rangées ne sont plus valables
    return { ok: true, maintenanceMode: Boolean(maintenanceMode), maintenanceMessage: maintenanceMessage?.slice(0, 300), themeNoel }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('Settings update error:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to update settings' })
  }
})
