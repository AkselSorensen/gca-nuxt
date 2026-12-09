export default defineNuxtRouteMiddleware(async (to) => {
  // Skip on server side
  if (process.server) return

  const { user, checkAuth, checked } = useAuth()

  // Ensure auth is checked before guarding routes
  if (!user.value) {
    await checkAuth()
  }

  // Admin routes - admin only
  // Si le serveur n'a pas répondu (lenteur), la session est inconnue : on laisse passer, l'API reste protégée côté serveur
  if (to.path.startsWith('/admin')) {
    if (!user.value) return checked.value ? navigateTo('/login') : undefined
    if (user.value.role !== 'admin') return navigateTo('/')
  }

  // Seller account (private) - seller or admin
  if (to.path.startsWith('/seller/account')) {
    if (!user.value) return checked.value ? navigateTo('/login') : undefined
    if (user.value.role !== 'seller' && user.value.role !== 'admin') return navigateTo('/')
  }
})
