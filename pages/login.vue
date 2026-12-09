<script setup lang="ts">
definePageMeta({ layout: 'auth' })
const { tr: trSeo } = useLang()
useSeoMeta({
  title: 'GSA Store - Login / Connexion',
  description: () => trSeo('Connectez-vous à GSA Store pour accéder à votre compte, vos téléchargements et vos avantages clients.', 'Sign in to GSA Store to access your account, your downloads and your customer perks.'),
  ogType: 'website',
  robots: 'noindex, nofollow',
})
const { login, user, checkAuth } = useAuth()
const { t, tr } = useLang()
const route = useRoute()
// ?admin=1 (bouton de l'écran de maintenance) → uniquement le formulaire admin
const adminOnly = route.query.admin === '1'
// ?seller=1 (bouton de l'écran de maintenance) → ouvre directement l'onglet vendeur
const sellerFlow = route.query.seller === '1'
const tab = ref(adminOnly ? 'admin' : sellerFlow ? 'seller' : 'user')
const email = ref('')
const password = ref('')
const error = ref(route.query.error === 'banned' ? tr("Votre compte a été suspendu. Contactez le support.", "Your account has been suspended. Please contact support.") : '')
const adminSession = computed(() => adminOnly && user.value?.role === 'admin')
const submitting = ref(false)
const pageRef = ref<HTMLElement | null>(null)

// Déjà connecté → pas de page de connexion
if (process.client) {
  onMounted(async () => {
    await checkAuth(true)
    // Via le bouton admin (?admin=1) : aucune redirection automatique, il faut cliquer ou se connecter.
    // Sur la page de connexion normale, un utilisateur déjà connecté retourne à l'accueil.
    if (user.value?.id && !adminOnly) {
      // Retour de connexion vendeur : direction sa boutique (ou la page d'attente de validation)
      if (sellerFlow && user.value.role === 'seller') navigateTo(user.value.slug ? '/seller/' + user.value.slug : '/seller/pending')
      else navigateTo('/')
    }
  })
}

// ?discord=required → l'utilisateur n'est pas membre du serveur Discord
const discordRequired = computed(() => route.query.discord === 'required')
// ?attempted=1 → il a tenté l'OAuth mais n'est toujours pas membre
const discordAttempted = computed(() => route.query.attempted === '1')

function discordLogin() {
  const isSeller = tab.value === 'seller'
  // Honore ?redirect= (ex. guest qui voulait acheter → retour sur la page produit)
  const redirect = route.query.redirect ? String(route.query.redirect) : ''
  const params = new URLSearchParams({
    return_url: redirect || (sellerFlow ? '/login?seller=1' : route.path),
    account_type: isSeller ? 'seller' : 'buyer',
  })
  window.location.href = '/auth/discord?' + params.toString()
}

// "Rejoindre le serveur" : ouvre l'invite Discord, puis relance automatiquement
// l'OAuth au retour sur l'onglet (si l'utilisateur a rejoint → connexion directe)
function joinDiscord() {
  window.open('https://discord.gg/KDsEzGRnKs', '_blank')
  let rechecked = false
  const onFocus = () => {
    if (rechecked) return
    rechecked = true
    window.removeEventListener('focus', onFocus)
    discordLogin()
  }
  window.addEventListener('focus', onFocus)
}

async function handleLogin() {
  error.value = ''; submitting.value = true
  try {
    const res = await login(email.value, password.value)
    const role = res?.user?.role || user?.value?.role
    const slug = res?.user?.slug || user?.value?.slug
    if (tab.value === 'admin' && role !== 'admin') {
      error.value = t('login.not_admin')
      submitting.value = false
      return
    }
    if (role === 'admin') navigateTo('/admin')
    else if (route.query.redirect) navigateTo(String(route.query.redirect))
    else if (role === 'seller' && slug) navigateTo('/seller/' + slug)
    else navigateTo('/')
  } catch (e: any) {
    error.value = e.data?.message || e.message || t('login.error')
  } finally { submitting.value = false }
}

onMounted(async () => {
  const { load, pageEntrance } = await import('~/composables/useAnimation')
  const { gsap } = await load()
  if (gsap) pageEntrance(gsap, pageRef.value)
})
</script>

<template>
  <div ref="pageRef" class="auth-page">
    <div class="auth-card anim-scale">
      <div class="auth-header anim-up">
        <NuxtLink to="/" class="auth-logo"><span class="logo-icon">G</span></NuxtLink>
        <h1>{{ t('login.title') }}</h1>
      </div>
      <div v-if="!adminOnly" class="auth-tabs">
        <button class="tab-btn" :class="{ active: tab === 'user' }" @click="tab = 'user'">{{ t('login.tab_user') }}</button>
        <button class="tab-btn" :class="{ active: tab === 'seller' }" @click="tab = 'seller'">{{ t('login.tab_seller') }}</button>
        <button class="tab-btn" :class="{ active: tab === 'admin' }" @click="tab = 'admin'">{{ t('login.tab_admin') }}</button>
      </div>

      <!-- Panneau : pas membre du serveur Discord -->
      <div v-if="discordRequired && tab !== 'admin'" class="join-panel anim-scale">
        <div class="join-icon">
          <IconDiscord :size="30" />
        </div>
        <h2>{{ t('login.join_title') }}</h2>
        <p>{{ t('login.join_desc') }}</p>
        <div v-if="discordAttempted" class="join-error">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {{ t('login.join_error') }}
        </div>
        <a href="https://discord.gg/KDsEzGRnKs" target="_blank" rel="noopener" class="btn-join" @click="joinDiscord">
          <IconDiscord :size="18" />
          {{ t('login.join_btn') }}
        </a>
        <button class="btn-retry" @click="discordLogin">{{ t('login.join_retry') }}</button>
      </div>

      <!-- Connexion Discord -->
      <div v-else-if="tab !== 'admin'" class="auth-form">
        <button class="btn-discord-main" @click="discordLogin">
          <IconDiscord :size="20" />
          {{ submitting ? t('login.redirecting') : (tab === 'seller' ? t('login.with_discord_seller') : t('login.with_discord')) }}
        </button>
        <p class="discord-note anim-fade">{{ t('login.discord_note') }}</p>
        <p class="auth-footer anim-fade">{{ t('login.no_account') }} <NuxtLink :to="route.query.redirect ? '/register?redirect=' + encodeURIComponent(String(route.query.redirect)) : '/register'">{{ t('nav.register') }}</NuxtLink></p>
      </div>

      <!-- Admin Login -->
      <form v-if="tab === 'admin'" @submit.prevent="handleLogin" class="auth-form">
        <div v-if="adminSession" class="admin-notice anim-left">
          <span>{{ tr('Session administrateur ouverte : ', 'Admin session open: ') + (user?.displayName || user?.email || '') }}</span>
          <button type="button" class="btn-submit btn-admin" style="margin-top:10px" @click="navigateTo('/admin')">{{ tr(`Ouvrir l'administration`, `Open the admin panel`) }}</button>
        </div>
        <div class="admin-notice anim-left">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>{{ t('login.admin_sub') }}</span>
        </div>
        <div class="field anim-up"><label>{{ t('login.email') }}</label><input v-model="email" type="email" placeholder="GSA" required /></div>
        <div class="field anim-up"><label>{{ t('login.password') }}</label><input v-model="password" type="password" placeholder="••••••••" required /></div>
        <p v-if="error" class="auth-error anim-fade">{{ error }}</p>
        <button type="submit" class="btn-submit btn-admin anim-up" :disabled="submitting">{{ submitting ? t('login.submitting') : t('login.access_admin') }}</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.auth-page { display:grid; place-items:center; min-height:100vh; padding:20px; }
.auth-card { width:100%; max-width:420px; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-lg); padding:36px; }
.auth-header { text-align:center; margin-bottom:20px; }
.auth-logo { display:inline-block; margin-bottom:10px; }
.logo-icon { width:44px;height:44px;display:grid;place-items:center;background:linear-gradient(135deg,var(--primary),var(--accent));border-radius:11px;color:#fff;font-weight:900;font-size:1.2rem; }
.auth-header h1 { font-size:1.4rem;font-weight:800;letter-spacing:-.03em; }

/* Tabs */
.auth-tabs { display:flex;background:rgba(255,255,255,0.03);border-radius:10px;padding:3px;margin-bottom:24px; }
.tab-btn { flex:1;padding:9px 12px;border-radius:8px;border:none;background:transparent;color:var(--text-muted);font-size:.83rem;font-weight:600;cursor:pointer;transition:all .2s; }
.tab-btn.active { background:var(--bg-surface);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,0.2); }

/* Discord */
.auth-form { display:grid;gap:16px; }
.discord-hero { display:flex;align-items:center;justify-content:center;gap:10px;padding:14px;border-radius:10px;background:rgba(88,101,242,0.06);border:1px solid rgba(88,101,242,0.15);font-weight:700;font-size:.92rem; }
.btn-discord-main { display:flex;align-items:center;justify-content:center;gap:10px;padding:14px;border-radius:10px;border:none;background:linear-gradient(135deg,#5865f2,#4752c4);color:#fff;font-size:.95rem;font-weight:700;cursor:pointer;transition:filter .2s,transform .2s;font-family:inherit;box-shadow:0 8px 24px rgba(88,101,242,0.25); }
.btn-discord-main:hover:not(:disabled) { filter:brightness(1.1); transform:translateY(-1px); }
.btn-discord-main:disabled { opacity:.6; cursor:not-allowed; }
.discord-note { margin:0; text-align:center; color:var(--text-muted); font-size:.78rem; }

/* Join panel */
.join-panel { display:grid; gap:14px; text-align:center; padding:10px 0; }
.join-icon { width:64px; height:64px; margin:0 auto; border-radius:50%; background:rgba(88,101,242,0.1); border:1px solid rgba(88,101,242,0.2); display:grid; place-items:center; color:#5865f2; }
.join-panel h2 { margin:0; font-size:1.15rem; font-weight:800; }
.join-panel p { margin:0; color:var(--text-secondary); font-size:.88rem; line-height:1.6; }
.btn-join { display:flex; align-items:center; justify-content:center; gap:10px; padding:14px; border-radius:10px; background:linear-gradient(135deg,#5865f2,#4752c4); color:#fff; font-weight:700; font-size:.92rem; text-decoration:none; transition:filter .2s,transform .2s; box-shadow:0 8px 24px rgba(88,101,242,0.25); }
.btn-join:hover { filter:brightness(1.1); transform:translateY(-1px); }
.btn-retry { padding:12px; border-radius:10px; border:1px solid var(--border); background:transparent; color:var(--text-secondary); font-weight:600; font-size:.85rem; cursor:pointer; transition:all .2s; font-family:inherit; }
.btn-retry:hover { background:rgba(255,255,255,0.04); }
.join-error { display:flex; align-items:flex-start; gap:8px; padding:12px 14px; border-radius:10px; background:rgba(248,113,113,0.08); border:1px solid rgba(248,113,113,0.25); color:var(--red); font-size:.82rem; line-height:1.5; text-align:left; }
.join-error svg { flex-shrink:0; margin-top:2px; }

.field { display:grid;gap:5px; }
.field label { font-size:.8rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.04em; }
.field input { padding:11px 14px;border-radius:8px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text);font-size:.9rem;outline:none;transition:border-color .2s; }
.field input:focus { border-color:var(--primary); }
.auth-error { color:var(--red);font-size:.85rem;padding:10px;border-radius:6px;background:rgba(248,113,113,0.1); }
.btn-submit { padding:12px;border-radius:8px;border:none;background:linear-gradient(135deg,var(--primary),var(--accent));color:#fff;font-size:.9rem;font-weight:600;transition:all .2s;cursor:pointer;font-family:inherit; }
.btn-submit:hover:not(:disabled) { opacity:.9;transform:translateY(-1px); }
.btn-submit:disabled { opacity:.5;cursor:not-allowed; }
.btn-admin { background:linear-gradient(135deg,#dc2626,#7c3aed); }
.auth-footer { text-align:center;font-size:.85rem;color:var(--text-secondary);margin-top:4px; }
.auth-footer a { color:var(--primary);font-weight:600; }
.admin-notice { display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:8px;background:rgba(220,38,38,0.06);border:1px solid rgba(220,38,38,0.12);color:var(--text-secondary);font-size:.82rem;line-height:1.4; }
.admin-notice svg { flex-shrink:0;color:#dc2626; }
</style>
