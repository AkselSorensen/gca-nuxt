<template>
  <div ref="pageRef" class="profile-page">
    <div class="container">
      <div class="page-header anim-up">
        <h1>{{ tr(`Mon profil`, `My profile`) }}</h1>
        <p>{{ tr(`Gérez vos informations personnelles, vos comptes liés et votre statut vendeur.`, `Manage your personal information, linked accounts and seller status.`) }}</p>
      </div>

      <div class="profile-grid">
        <!-- Profil -->
        <div class="pcard anim-card">
          <div class="pcard-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <h2>{{ tr(`Informations personnelles`, `Personal information`) }}</h2>
          </div>
          <div class="pcard-body">
            <div class="avatar-preview">
              <img v-if="form.avatarUrl" :src="form.avatarUrl" alt="Avatar" class="avatar-img" />
              <div v-else class="avatar-placeholder">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
              <div class="avatar-meta">
                <strong>{{ form.displayName || '-' }}</strong>
                <span>{{ form.email || '' }}</span>
              </div>
            </div>
            <div class="field">
              <label>{{ tr(`Nom d'affichage`, `Display name`) }}</label>
              <input v-model="form.displayName" type="text" />
            </div>
            <div class="field">
              <label>Email</label>
              <input v-model="form.email" type="email" />
            </div>
            <button class="btn-save" :disabled="saving" @click="saveProfile">
              {{ saving ? tr('Enregistrement...', 'Saving...') : tr('Enregistrer', 'Save') }}
            </button>
            <span v-if="profileMsg" class="msg" :class="{ err: profileError }">{{ profileMsg }}</span>
          </div>
        </div>

        <!-- Comptes liés -->
        <div class="pcard anim-card">
          <div class="pcard-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <h2>{{ tr(`Comptes liés`, `Linked accounts`) }}</h2>
          </div>
          <div class="pcard-body link-body">
            <div class="link-item" :class="{ linked: user?.discordId }">
              <div class="link-brand brand-discord">
                <IconDiscord :size="22" />
              </div>
              <div class="link-meta">
                <strong>Discord</strong>
                <span class="link-status" :class="{ on: user?.discordId }">{{ user?.discordId ? tr('Connecté', 'Connected') : tr('Non connecté', 'Not connected') }}</span>
                <p class="link-desc">{{ tr(`Associez votre compte Discord pour la vérification et la communauté.`, `Link your Discord account for verification and the community.`) }}</p>
              </div>
              <div class="link-actions">
                <button v-if="user?.discordId" class="btn-link-ghost" @click="copyId(user.discordId)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  {{ copied ? tr('Copié !', 'Copied!') : tr('Copier l\'ID', 'Copy ID') }}
                </button>
                <button v-else class="btn-link-brand btn-discord-brand" @click="linkDiscord">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  {{ tr(`Lier`, `Link`) }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Stripe Connect (vendeurs) -->
        <div v-if="isSeller" class="pcard anim-card stripe-card">
          <div class="pcard-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <h2>{{ tr(`Paiements Stripe`, `Stripe payments`) }}</h2>
          </div>
          <div class="pcard-body">
            <div v-if="stripeStatus === 'linked'" class="seller-approved">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
              <div>
                <strong>{{ tr(`Compte Stripe connecté`, `Stripe account connected`) }}</strong>
                <span>{{ tr(`Vos revenus sont transférés sur ce compte.`, `Your earnings are transferred to this account.`) }}</span>
              </div>
            </div>
            <template v-else>
              <p class="seller-hint">{{ tr(`Pour recevoir vos revenus, associez votre compte Stripe. Vous serez redirigé vers Stripe pour finaliser l'onboarding.`, `To receive your earnings, link your Stripe account. You will be redirected to Stripe to complete onboarding.`) }}</p>
              <button class="btn-save" :disabled="stripeLoading" @click="connectStripe">
                {{ stripeLoading ? tr('Redirection...', 'Redirecting...') : tr('Lier mon compte Stripe', 'Link my Stripe account') }}
              </button>
              <span v-if="stripeMsg" class="msg" :class="{ err: stripeError }">{{ stripeMsg }}</span>
            </template>
          </div>
        </div>

        <!-- Statut vendeur -->
        <div class="pcard anim-card seller-card">
          <div class="pcard-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            <h2>{{ tr(`Statut vendeur`, `Seller status`) }}</h2>
          </div>
          <div class="pcard-body">
            <!-- Déjà vendeur -->
            <template v-if="user?.role === 'seller' || user?.role === 'admin'">
              <div class="seller-approved">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                <div>
                  <strong>{{ tr(`Votre compte vendeur est actif`, `Your seller account is active`) }}</strong>
                  <span>{{ tr(`Vous pouvez gérer votre boutique et vos revenus.`, `You can manage your shop and your earnings.`) }}</span>
                </div>
              </div>
              <NuxtLink to="/seller/account" class="btn-save">{{ tr(`Accéder à mon espace vendeur`, `Go to my seller area`) }}</NuxtLink>
            </template>

            <!-- En attente -->
            <template v-else-if="user?.sellerStatus === 'pending'">
              <div class="seller-pending">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f5b342" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <div>
                  <strong>{{ tr(`Demande en attente de validation`, `Request pending approval`) }}</strong>
                  <span>{{ tr(`L'équipe GSA examine votre demande sous 24-48h. Vous serez notifié dès l'activation.`, `The GSA team is reviewing your request within 24-48h. You will be notified as soon as it is activated.`) }}</span>
                </div>
              </div>
            </template>

            <!-- Refusé -->
            <template v-else-if="user?.sellerStatus === 'rejected'">
              <div class="seller-rejected">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                <div>
                  <strong>{{ tr(`Demande refusée`, `Request declined`) }}</strong>
                  <span>{{ tr(`Votre demande a été refusée. Vous pouvez soumettre une nouvelle demande.`, `Your request was declined. You can submit a new request.`) }}</span>
                </div>
              </div>
              <form class="seller-form" @submit.prevent="submitSellerRequest">
                <div class="field"><label>{{ tr(`Nom de la boutique`, `Shop name`) }}</label><input v-model="sellerForm.shopName" type="text" required /></div>
                <div class="field"><label>{{ tr(`Description / Bio`, `Description / Bio`) }}</label><textarea v-model="sellerForm.bio" rows="3" :placeholder="tr(`Présentez votre travail, vos créations...`, `Present your work and your creations...`)"></textarea></div>
                <div class="field"><label>Discord</label>
                  <div v-if="user?.discordTag" class="discord-linked">
                    <IconDiscord :size="16" />
                    <span>{{ tr(`Discord lié`, `Discord linked`) }} - <strong>{{ user.discordTag }}</strong></span>
                  </div>
                  <button v-else type="button" class="btn-discord-link" @click="linkDiscord">
                    <IconDiscord :size="16" />
                    {{ tr(`Lier mon compte Discord`, `Link my Discord account`) }}
                  </button>
                </div>
                <label class="seller-terms"><input v-model="sellerTerms" type="checkbox" required /> <span>{{ tr(`J'ai lu et j'accepte le`, `I have read and accept the`) }} <NuxtLink to="/contrat-vendeur" target="_blank">{{ tr(`contrat vendeur`, `seller contract`) }}</NuxtLink></span></label>
                <button class="btn-save" type="submit" :disabled="sellerSending">
                  {{ sellerSending ? tr('Envoi...', 'Sending...') : tr('Envoyer la demande', 'Send request') }}
                </button>
              </form>
            </template>

            <!-- Jamais demandé -->
            <template v-else>
              <p class="seller-hint">{{ tr(`Vendez vos créations sur GSA Store : scripts, modèles, maps et plus. Rejoignez les créateurs de la marketplace.`, `Sell your creations on GSA Store: scripts, models, maps and more. Join the marketplace creators.`) }}</p>
              <form class="seller-form" @submit.prevent="submitSellerRequest">
                <div class="field"><label>{{ tr(`Nom de la boutique`, `Shop name`) }}</label><input v-model="sellerForm.shopName" type="text" required :placeholder="tr(`Ma boutique`, `My shop`)" /></div>
                <div class="field"><label>{{ tr(`Description / Bio`, `Description / Bio`) }}</label><textarea v-model="sellerForm.bio" rows="3" :placeholder="tr(`Présentez votre travail, vos créations...`, `Present your work and your creations...`)"></textarea></div>
                <div class="field"><label>Discord</label>
                  <div v-if="user?.discordTag" class="discord-linked">
                    <IconDiscord :size="16" />
                    <span>{{ tr(`Discord lié`, `Discord linked`) }} - <strong>{{ user.discordTag }}</strong></span>
                  </div>
                  <button v-else type="button" class="btn-discord-link" @click="linkDiscord">
                    <IconDiscord :size="16" />
                    {{ tr(`Lier mon compte Discord`, `Link my Discord account`) }}
                  </button>
                </div>
                <label class="seller-terms"><input v-model="sellerTerms" type="checkbox" required /> <span>{{ tr(`J'ai lu et j'accepte le`, `I have read and accept the`) }} <NuxtLink to="/contrat-vendeur" target="_blank">{{ tr(`contrat vendeur`, `seller contract`) }}</NuxtLink></span></label>
                <button class="btn-save" type="submit" :disabled="sellerSending">
                  {{ sellerSending ? tr('Envoi...', 'Sending...') : tr('Devenir vendeur', 'Become a seller') }}
                </button>
              </form>
            </template>

            <span v-if="sellerMsg" class="msg" :class="{ err: sellerError }">{{ sellerMsg }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ robots: 'noindex, nofollow' })
definePageMeta({ layout: 'default' })
const { t, tr } = useLang()
const config = useRuntimeConfig()
const api = config.public.apiOrigin
const pageRef = ref<HTMLElement | null>(null)

const { user, checkAuth } = useAuth()
const saving = ref(false)
const profileMsg = ref('')
const profileError = ref(false)
const avatarError = ref(false)
const copied = ref(false)
const sellerSending = ref(false)
const sellerMsg = ref('')
const sellerError = ref(false)

const form = reactive({ displayName: '', email: '', avatarUrl: '' })
const sellerForm = reactive({ shopName: '', bio: '', discordTag: '' })
const sellerTerms = ref(false)

const isSeller = computed(() => user.value?.role === 'seller' || user.value?.role === 'admin')
const stripeStatus = ref('loading')
const stripeMsg = ref('')
const stripeError = ref(false)
const stripeLoading = ref(false)

onMounted(async () => {
  await checkAuth()
  if (user.value) {
    form.displayName = user.value.displayName || ''
    form.email = user.value.email || ''
    form.avatarUrl = user.value.avatarUrl || ''
    sellerForm.shopName = user.value.shopName || ''
    sellerForm.bio = user.value.sellerDescription || ''
    sellerForm.discordTag = user.value.discordTag || ''
  }
  if (isSeller.value) checkStripeConnect()
  const { load, pageEntrance } = await import('~/composables/useAnimation')
  const { gsap } = await load()
  if (gsap) pageEntrance(gsap, pageRef.value)
})

async function checkStripeConnect() {
  stripeStatus.value = 'loading'
  stripeMsg.value = ''
  try {
    const res = await $fetch(api + '/api/stripe/connect/status', { credentials: 'include' })
    if (res.connected) {
      stripeStatus.value = 'linked'
      stripeMsg.value = tr("Compte Stripe connecté ✓", "Stripe account connected ✓")
    } else {
      stripeStatus.value = 'unlinked'
      stripeMsg.value = ''
    }
  } catch (e: any) {
    stripeStatus.value = 'unlinked'
    stripeMsg.value = tr('Erreur: ', 'Error: ') + (e?.data?.message || e?.message || tr('vérification impossible', 'verification failed'))
    stripeError.value = true
  }
}

async function connectStripe() {
  stripeLoading.value = true
  stripeError.value = false
  stripeMsg.value = ''
  try {
    const res = await $fetch(api + '/api/stripe/connect', { method: 'POST', credentials: 'include' })
    if (res.connected) {
      stripeStatus.value = 'linked'
      stripeMsg.value = tr('Compte Stripe connecté ✓', 'Stripe account connected ✓')
    } else if (res.url) {
      window.location.href = res.url
    } else {
      stripeMsg.value = tr("Réponse inattendue du serveur", "Unexpected server response")
      stripeError.value = true
    }
  } catch (e: any) {
    stripeError.value = true
    stripeMsg.value = e?.data?.message || e?.message || tr('Erreur de connexion Stripe', 'Stripe connection error')
  } finally {
    stripeLoading.value = false
  }
}

async function saveProfile() {
  saving.value = true
  profileError.value = false
  try {
    const res = await $fetch(api + '/api/profile', {
      method: 'PATCH',
      credentials: 'include',
      body: { displayName: form.displayName, email: form.email },
    })
    if (user.value) user.value = res.user
    profileMsg.value = tr("Profil mis à jour ✓", "Profile updated ✓")
  } catch (e: any) {
    profileError.value = true
    profileMsg.value = e?.data?.message || e?.message || tr("Erreur lors de la mise à jour", "Update failed")
  } finally {
    saving.value = false
    setTimeout(() => (profileMsg.value = ''), 3500)
  }
}

async function submitSellerRequest() {
  sellerSending.value = true
  sellerError.value = false
  try {
    const res = await $fetch(api + '/api/seller/request', {
      method: 'POST',
      credentials: 'include',
      body: { shopName: sellerForm.shopName, bio: sellerForm.bio, discordTag: sellerForm.discordTag, acceptTerms: sellerTerms.value },
    })
    sellerMsg.value = res.message || tr("Demande envoyée !", "Request sent!")
    if (user.value) user.value = { ...user.value, sellerStatus: 'pending' }
  } catch (e: any) {
    sellerError.value = true
    sellerMsg.value = e?.data?.message || e?.message || tr('Erreur lors de l’envoi', 'Error while sending')
  } finally {
    sellerSending.value = false
  }
}

function linkDiscord() {
  window.location.href = '/auth/discord?return_url=' + encodeURIComponent('/profile')
}
async function copyId(id: string) {
  try {
    await navigator.clipboard.writeText(id)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch { /* ignore */ }
}
</script>

<style scoped>
.profile-page { padding: 48px 0 80px; }
.page-header { text-align: center; margin-bottom: 36px; }
.page-header h1 { font-size: 1.8rem; font-weight: 900; margin: 0 0 6px; }
.page-header p { color: var(--text-secondary); font-size: .95rem; margin: 0; }
.profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 980px; margin: 0 auto; }
@media (max-width: 860px) { .profile-grid { grid-template-columns: 1fr; } }
.pcard { border-radius: 14px; border: 1px solid var(--border); background: var(--bg-card); overflow: hidden; }
.seller-card { grid-column: 1 / -1; }
.pcard-header { display: flex; align-items: center; gap: 10px; padding: 16px 20px; border-bottom: 1px solid var(--border); }
.pcard-header svg { color: var(--primary); }
.pcard-header h2 { margin: 0; font-size: 1rem; font-weight: 700; }
.pcard-body { padding: 20px; display: grid; gap: 14px; }
.field { display: grid; gap: 6px; }
.avatar-preview { display: flex; align-items: center; gap: 16px; padding: 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg-surface); }
.avatar-img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 3px solid rgba(47,125,246,0.25); flex-shrink: 0; }
.avatar-placeholder { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; background: rgba(47,125,246,0.08); color: var(--text-muted); flex-shrink: 0; }
.avatar-meta { display: grid; gap: 3px; min-width: 0; }
.avatar-meta strong { font-size: 1rem; }
.avatar-meta span { font-size: .8rem; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; }
.avatar-err { color: var(--red); font-size: .75rem; }
.field label { font-size: .78rem; font-weight: 600; color: var(--text-secondary); }
.field input, .field textarea {
  padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border);
  background: var(--bg-surface); color: var(--foreground); font-size: .88rem; font-family: inherit;
  width: 100%; box-sizing: border-box; outline: none; transition: border-color .15s;
}
.field input:focus, .field textarea:focus { border-color: var(--primary); }
.btn-save { padding: 11px 18px; border-radius: 8px; border: none; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; font-size: .88rem; font-weight: 700; cursor: pointer; font-family: inherit; width: fit-content; text-decoration: none; display: inline-block; }
.btn-save:hover:not(:disabled) { opacity: .9; }
.btn-save:disabled { opacity: .5; cursor: not-allowed; }
.msg { font-size: .8rem; color: var(--green); }
.msg.err { color: var(--red); }
.link-body { display: grid; gap: 14px; }
.link-item { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--bg-surface); }
.link-brand { width: 44px; height: 44px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; }
.brand-discord { background: rgba(88,101,242,0.12); color: #5865f2; }
.link-meta { flex: 1; min-width: 0; display: grid; gap: 2px; }
.link-meta strong { font-size: .88rem; }
.link-status { font-size: .72rem; font-weight: 600; color: var(--text-muted); }
.link-status.on { color: var(--green); }
.link-desc { margin: 0; font-size: .78rem; color: var(--text-muted); }
.link-actions { display: flex; gap: 8px; }
.btn-link-ghost { padding: 7px 12px; border-radius: 6px; border: 1px solid var(--border); background: transparent; color: var(--text-secondary); font-size: .75rem; font-weight: 600; cursor: pointer; font-family: inherit; }
.btn-link-brand { padding: 7px 14px; border-radius: 6px; border: none; color: #fff; font-size: .78rem; font-weight: 700; cursor: pointer; font-family: inherit; display: flex; align-items: center; gap: 6px; }
.btn-discord-brand { background: #5865f2; }
.seller-hint { color: var(--text-secondary); font-size: .88rem; margin: 0; line-height: 1.6; }
.seller-form { display: grid; gap: 12px; margin-top: 4px; }
.btn-discord-link { display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 14px;border-radius:8px;border:1px solid rgba(88,101,242,0.35);background:rgba(88,101,242,0.08);color:#8b95f5;font-size:.85rem;font-weight:700;cursor:pointer;transition:all .2s;font-family:inherit; }
.btn-discord-link:hover { background:rgba(88,101,242,0.18);border-color:rgba(88,101,242,0.6); }
.discord-linked { display:flex;align-items:center;gap:8px;padding:11px 14px;border-radius:8px;border:1px solid rgba(110,231,183,0.25);background:rgba(110,231,183,0.06);color:var(--text-secondary);font-size:.85rem; }
.discord-linked strong { color:var(--green); }
.seller-approved, .seller-pending, .seller-rejected { display: flex; gap: 14px; align-items: center; padding: 14px; border-radius: 10px; }
.seller-approved { background: rgba(110,231,183,0.08); border: 1px solid rgba(110,231,183,0.2); }
.seller-pending { background: rgba(245,179,66,0.08); border: 1px solid rgba(245,179,66,0.2); }
.seller-rejected { background: rgba(248,113,113,0.08); border: 1px solid rgba(248,113,113,0.2); }
.seller-approved div, .seller-pending div, .seller-rejected div { display: grid; gap: 2px; }
.seller-approved strong { color: var(--green); }
.seller-pending strong { color: #f5b342; }
.seller-rejected strong { color: var(--red); }
.seller-approved span, .seller-pending span, .seller-rejected span { font-size: .82rem; color: var(--text-secondary); }
.seller-terms { display:flex;align-items:flex-start;gap:8px;font-size:.85rem;color:var(--text-secondary);margin:4px 0 12px; }
.seller-terms input { margin-top:3px; }
.seller-terms a { color:var(--primary,#6d94ff);text-decoration:underline; }
</style>
