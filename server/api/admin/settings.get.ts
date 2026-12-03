// GET /api/admin/settings - maintenance + landing config (réplique du monolithe)
import { defineEventHandler, createError } from 'h3'
import { requireAdmin } from '../../utils/auth'
import { query } from '../../services/db'

export default defineEventHandler(async (event) => {
  try {
    await requireAdmin(event)
    const result = await query("SELECT key, value FROM settings WHERE key IN ('maintenance_mode', 'maintenance_message', 'theme_noel', 'launch_at', 'launch_from')")
    const settings = Object.fromEntries(result.rows.map((row: { key: string; value: string }) => [row.key, row.value]))
    const landingConfig = await query('SELECT * FROM admin_landing_config ORDER BY id ASC')
    return {
      maintenanceMode: settings.maintenance_mode === 'true',
      maintenanceMessage: settings.maintenance_message || 'Le site est temporairement indisponible afin d’effectuer quelques améliorations. Merci de votre patience.',
      launchAt: Number.isFinite(Date.parse(settings.launch_at || '')) ? new Date(settings.launch_at).toISOString() : '',
      launchFrom: Number.isFinite(Date.parse(settings.launch_from || '')) ? new Date(settings.launch_from).toISOString() : '',
      themeNoel: ['on', 'off'].includes(settings.theme_noel) ? settings.theme_noel : 'auto',
      landingConfig: landingConfig.rows,
    }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('Settings fetch error:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to fetch settings' })
  }
})
