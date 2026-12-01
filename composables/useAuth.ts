// Une seule vérification de session à la fois (avant : chaque page et chaque composant relançait /api/me)
let inflight: Promise<void> | null = null

export const useAuth = () => {
  const user = useState('auth-user', () => null)
  const loading = useState('auth-loading', () => true)
  const checked = useState('auth-checked', () => false)
  const config = useRuntimeConfig()
  const api = config.public.apiOrigin

  // Auto-check auth on first call
  if (process.client && user.value === null && !checked.value) {
    checkAuth()
  }

  // force = true : revérifie auprès du serveur (retour de connexion). Sinon la session déjà connue est réutilisée.
  async function checkAuth(force = false) {
    if (!force && checked.value) return
    if (inflight) return inflight
    inflight = doCheck().finally(() => { inflight = null })
    return inflight
  }

  async function doCheck() {
    try {
      const res = await $fetch(api + '/api/me', {
        credentials: 'include'
      })
      // res = { authenticated, user, cart } - ne PAS affecter l'objet entier
      // (res.user null => user.value = null, pas l'objet {authenticated:false})
      user.value = res?.user || null
    } catch { user.value = null }
    finally { loading.value = false; checked.value = true }
  }

  async function login(email: string, password: string) {
    const res = await $fetch(api + '/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      body: { email, password }
    })
    user.value = res.user || res
    checked.value = true
    return res
  }

  async function register(data: { displayName: string; email: string; password: string; shopName?: string; discord?: string }) {
    const res = await $fetch(api + '/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      body: data
    })
    return res
  }

  async function logout() {
    try {
      await $fetch(api + '/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {}
    user.value = null
    // Vide le panier local (réservé aux connectés) à la déconnexion
    try { localStorage.removeItem('gsa-cart') } catch {}
    // Rechargement complet : garantit que le cookie supprimé est bien pris en
    // compte et que checkAuth repart de zéro (navigateTo gardait l'état fantôme)
    window.location.href = '/'
  }

  return { user, loading, checkAuth, login, register, logout }
}
