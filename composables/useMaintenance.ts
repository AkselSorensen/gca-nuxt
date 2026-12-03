export type MaintenanceSettings = { enabled: boolean; message: string; launchAt?: string; launchFrom?: string }

const DEFAULT_MESSAGE = 'Le site est temporairement indisponible afin d’effectuer quelques améliorations. Merci de votre patience.'

export const useMaintenance = () => {
  const settings = useState<MaintenanceSettings>('site-maintenance', () => ({ enabled: false, message: DEFAULT_MESSAGE }))

  async function refresh() {
    try {
      const result = await $fetch<{ maintenanceMode: boolean; maintenanceMessage?: string; themeNoel?: string; launchAt?: string; launchFrom?: string }>('/api/maintenance')
      useState<string>('site-theme-noel', () => 'auto').value = result.themeNoel || 'auto'
      settings.value = {
        enabled: Boolean(result.maintenanceMode),
        message: result.maintenanceMessage || DEFAULT_MESSAGE,
        launchAt: result.launchAt || '',
        launchFrom: result.launchFrom || '',
      }
    } catch {
      settings.value = { enabled: false, message: DEFAULT_MESSAGE }
    }
  }

  function update(enabled: boolean, message: string, launchAt = '', launchFrom = '') {
    settings.value = { enabled, message: message || DEFAULT_MESSAGE, launchAt, launchFrom }
  }

  return { settings, refresh, update, defaultMessage: DEFAULT_MESSAGE }
}
