import { defineEventHandler } from 'h3'
import { query } from '../services/db'
import { memo, clearMemo } from '../utils/memo'

const DEFAULT_MESSAGE = 'Le site est temporairement indisponible afin d’effectuer quelques améliorations. Merci de votre patience.'

// Lu par chaque onglet ouvert toutes les 30 s et à chaque changement de page : 5 s de mémoire suffisent
export default defineEventHandler(async () => {
  // Jamais de valeur périmée (la maintenance doit s'arrêter pile à l'heure) ; si l'heure d'ouverture est passée, on relit tout de suite
  const r: any = await memo('maintenance-status', 5_000, loadStatus, 1)
  if (r?.launchAt && Date.parse(r.launchAt) <= Date.now()) { clearMemo(); return loadStatus() }
  return r
})

async function loadStatus() {
  try {
    const result = await query("SELECT key, value FROM settings WHERE key IN ('maintenance_mode', 'maintenance_message', 'theme_noel', 'launch_at', 'launch_from')")
    const values = Object.fromEntries(result.rows.map((row: { key: string; value: string }) => [row.key, row.value]))
    // Compte à rebours de réouverture : à l'heure dite, la maintenance s'arrête toute seule
    let maintenanceMode = values.maintenance_mode === 'true'
    let launchAt = ''
    const at = Date.parse(values.launch_at || '')
    if (maintenanceMode && Number.isFinite(at)) {
      if (Date.now() >= at) {
        maintenanceMode = false
        query("UPDATE settings SET value = 'false' WHERE key = 'maintenance_mode'").catch(() => {})
      } else {
        launchAt = new Date(at).toISOString()
      }
    }
    return {
      maintenanceMode,
      launchAt,
      launchFrom: launchAt && Number.isFinite(Date.parse(values.launch_from || '')) ? new Date(values.launch_from).toISOString() : '',
      maintenanceMessage: values.maintenance_message || DEFAULT_MESSAGE,
      // Thème de Noël : 'auto' (1er déc. → 6 janv.), 'on' (toujours) ou 'off'
      themeNoel: ['on', 'off'].includes(values.theme_noel) ? values.theme_noel : 'auto',
    }
  } catch (error) {
    console.error('Maintenance status error:', error)
    return { maintenanceMode: false, launchAt: '', launchFrom: '', maintenanceMessage: DEFAULT_MESSAGE, themeNoel: 'auto' }
  }
}
