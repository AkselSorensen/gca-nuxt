// Thème de Noël : réglé dans l'admin (auto / toujours / désactivé) et coupable par chaque visiteur.
// auto = du 1er décembre au 6 janvier.
export const useNoel = () => {
  const mode = useState<string>('site-theme-noel', () => 'auto')
  // Choix du visiteur (cookie : lu côté serveur, pas de clignotement)
  const visitorOff = useCookie<string>('gsa-noel-off', { default: () => '', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', path: '/' })

  const inSeason = computed(() => {
    const d = new Date()
    const m = d.getMonth() // 0 = janvier
    return m === 11 || (m === 0 && d.getDate() <= 6)
  })
  // Le thème est actif pour le site (réglage admin + dates)
  const siteActive = computed(() => mode.value === 'on' || (mode.value === 'auto' && inSeason.value))
  // …et pour ce visiteur (il peut le couper)
  const on = computed(() => siteActive.value && visitorOff.value !== '1')

  // Jours avant Noël (null après le 25)
  const daysLeft = computed<number | null>(() => {
    const now = new Date()
    const noel = new Date(now.getFullYear(), 11, 25)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const diff = Math.round((noel.getTime() - today.getTime()) / 86400000)
    return diff >= 0 ? diff : null
  })

  function toggle() { visitorOff.value = visitorOff.value === '1' ? '' : '1' }
  return { mode, siteActive, on, daysLeft, toggle }
}
