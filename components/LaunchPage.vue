<template>
  <div class="launch" role="main">
    <!-- Bandeau d'annonce -->
    <div class="l-banner">
      <span class="l-live"><i></i>{{ tr('Ouverture dans', 'Opening in') }} <b class="tick">{{ clock }}</b></span>
      <span class="l-banner-date">{{ openLabel }}</span>
      <a :href="discord" target="_blank" rel="noopener" class="l-banner-link">{{ tr('Suivre sur Discord', 'Follow on Discord') }}</a>
    </div>

    <!-- En-tête -->
    <header class="l-nav">
      <div class="l-brand"><img src="/logo-sm.webp" alt="GSA" width="66" height="44" /><small>MARKETPLACE</small></div>
      <a href="/login?admin=1" class="l-ghost">{{ tr('Connexion admin', 'Admin login') }}</a>
    </header>

    <!-- Hero -->
    <section class="l-hero">
      <div class="l-glow"></div>
      <div class="l-hero-copy">
        <div class="l-chip"><i></i>{{ tr('OUVERTURE PUBLIQUE', 'PUBLIC OPENING') }} · {{ openShort }}</div>
        <h1>{{ tr('La boutique', 'The store') }}<br />{{ tr('des créateurs', 'for creators') }}<br /><span>{{ countdownTitle }}</span></h1>
        <p class="l-desc">{{ message }}</p>

        <div class="l-clock" :aria-label="tr('Temps restant avant l\'ouverture', 'Time left before opening')">
          <div v-if="parts.d > 0" class="l-cell"><div class="l-num tick">{{ pad(parts.d) }}</div><span>{{ tr('JOURS', 'DAYS') }}</span></div>
          <div v-if="parts.d > 0" class="l-sep">:</div>
          <div class="l-cell"><div class="l-num tick">{{ ready ? pad(parts.h) : '--' }}</div><span>{{ tr('HEURES', 'HOURS') }}</span></div>
          <div class="l-sep">:</div>
          <div class="l-cell"><div class="l-num tick">{{ ready ? pad(parts.m) : '--' }}</div><span>{{ tr('MINUTES', 'MINUTES') }}</span></div>
          <div class="l-sep">:</div>
          <div class="l-cell"><div class="l-num tick l-sec">{{ ready ? pad(parts.s) : '--' }}</div><span>{{ tr('SECONDES', 'SECONDS') }}</span></div>
        </div>

        <div class="l-actions">
          <a :href="discord" target="_blank" rel="noopener" class="l-primary">{{ tr('Être prévenu sur Discord', 'Get notified on Discord') }}</a>
          <button type="button" class="l-ghost l-btn" @click="addToCalendar">{{ tr('Ajouter au calendrier', 'Add to calendar') }}</button>
        </div>
      </div>

      <div v-if="hero.length" class="l-collage" aria-hidden="true">
        <figure v-for="(p, i) in hero" :key="p.id" :class="'l-card c' + i">
          <img :src="mediaSrc(p.thumbnail, 640)" :alt="pTitle(p)" width="640" height="440" decoding="async" />
          <figcaption><b>{{ pTitle(p) }}</b><span>{{ p.category || 'Map' }}</span></figcaption>
        </figure>
        <div class="l-stamp">✦ {{ tr('VÉRIFIÉ PAR UN HUMAIN', 'HUMAN-VERIFIED') }}</div>
      </div>
    </section>

    <!-- Chronologie -->
    <section class="l-wrap">
      <div class="l-timeline">
        <div class="l-track"><i class="l-fill" :style="{ width: progress + '%' }"></i><b class="l-dot l-start"></b><b class="l-dot l-now" :style="{ left: progress + '%' }"></b><b class="l-dot l-end"></b></div>
        <div class="l-tl-labels">
          <div><strong>{{ tr('Maintenance commencée', 'Maintenance started') }}</strong><span>{{ startLabel }}</span></div>
          <div class="l-c"><strong class="l-accent">{{ tr('Maintenant', 'Now') }}</strong><span>{{ tr('Dernières vérifications', 'Final checks') }}</span></div>
          <div class="l-r"><strong>{{ tr('Ouverture publique', 'Public opening') }}</strong><span>{{ openLabel }}</span></div>
        </div>
      </div>
    </section>

    <!-- Au programme -->
    <section v-if="programme.length" class="l-wrap l-section">
      <div class="l-head">
        <div><small>{{ tr('AU PROGRAMME', 'COMING UP') }}</small><h2>{{ total }} {{ tr('assets prêts', 'assets ready') }}<br />{{ tr('dès la première minute', 'from the very first minute') }}</h2></div>
        <p>{{ tr('Chaque fichier est testé avant d\'entrer en boutique, pour que vous le déployiez sans mauvaise surprise.', 'Every file is tested before it reaches the store, so you can deploy it with no surprises.') }}</p>
      </div>
      <div class="l-bento">
        <figure v-for="(p, i) in programme" :key="p.id" :class="['l-tile', i === 0 ? 'big' : '']">
          <img :src="mediaSrc(p.thumbnail, i === 0 ? 1280 : 640)" :alt="pTitle(p)" loading="lazy" decoding="async" />
          <figcaption><div><b>{{ pTitle(p) }}</b><span v-if="i === 0">{{ p.category || 'Map' }}</span></div><em>{{ fmtPrice(p.price, locale === 'en') }}</em></figcaption>
        </figure>
        <div v-if="counts.length" class="l-stats">
          <div v-for="c in counts" :key="c.slug"><b>{{ c.count }}</b><span>{{ c.name }}</span></div>
        </div>
      </div>
    </section>

    <!-- Pourquoi -->
    <section class="l-wrap l-section">
      <div class="l-why">
        <div><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#9382ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg><h3>{{ tr('Vérification humaine', 'Human verification') }}</h3><p>{{ tr('Chaque produit est contrôlé à la main avant sa mise en vente.', 'Every product is checked by hand before it goes on sale.') }}</p></div>
        <div><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#75a8ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/></svg><h3>{{ tr('Prêts à déployer', 'Ready to deploy') }}</h3><p>{{ tr('Téléchargement immédiat après l\'achat, fichiers organisés et guide d\'installation.', 'Instant download after purchase, organised files and an installation guide.') }}</p></div>
        <div><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#75cbb0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c.6 4.8 2.2 6.4 7 7-4.8.6-6.4 2.2-7 7-.6-4.8-2.2-6.4-7-7 4.8-.6 6.4-2.2 7-7z"/></svg><h3>{{ tr('Pensé par un créateur', 'Built by a creator') }}</h3><p>{{ tr('GSA est construit par un créateur, pour les créateurs et leurs projets.', 'GSA is built by a creator, for creators and their projects.') }}</p></div>
      </div>
    </section>

    <!-- Partenaires -->
    <section v-if="partners.length" class="l-wrap l-section l-partners">
      <small>{{ tr('ILS SERONT LÀ DÈS L\'OUVERTURE', 'THEY WILL BE THERE FROM DAY ONE') }}</small>
      <div class="l-logos">
        <div v-for="(c, i) in partners" :key="i"><img :src="c.image" :alt="c.name" width="72" height="72" loading="lazy" decoding="async" /><span>{{ c.name }}</span></div>
      </div>
    </section>

    <!-- Dernier appel -->
    <section class="l-wrap l-section">
      <div class="l-final">
        <div>
          <h2>{{ tr('Soyez là à l\'ouverture', 'Be there at the opening') }}</h2>
          <p>{{ tr('Suivez le lancement sur le Discord et profitez des avantages clients dès la première minute.', 'Follow the launch on Discord and enjoy customer perks from the first minute.') }}</p>
          <a :href="discord" target="_blank" rel="noopener" class="l-primary">{{ tr('Rejoindre le Discord', 'Join the Discord') }}</a>
        </div>
        <div class="l-mini">
          <div v-if="parts.d > 0"><b class="tick">{{ pad(parts.d) }}</b><span>J</span></div>
          <div><b class="tick">{{ ready ? pad(parts.h) : '--' }}</b><span>H</span></div>
          <div><b class="tick">{{ ready ? pad(parts.m) : '--' }}</b><span>MIN</span></div>
          <div><b class="tick l-sec">{{ ready ? pad(parts.s) : '--' }}</b><span>SEC</span></div>
        </div>
      </div>
    </section>

    <footer class="l-foot"><span>© {{ new Date().getFullYear() }} GSA Marketplace</span><span>{{ tr('GSA, un standard à venir.', 'GSA, a standard to come.') }}</span></footer>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ launchAt: string; launchFrom?: string; message?: string }>()
const { tr, locale } = useLang()
const discord = 'https://discord.gg/KDsEzGRnKs'

// ─── Compte à rebours (affiché après le montage : pas de décalage serveur / navigateur) ───
const ready = ref(false)
const now = ref(0)
const target = computed(() => Date.parse(props.launchAt))
const left = computed(() => Math.max(0, target.value - now.value))
const parts = computed(() => {
  const s = Math.floor(left.value / 1000)
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
})
const pad = (n: number) => String(n).padStart(2, '0')
const clock = computed(() => (ready.value ? `${parts.value.d > 0 ? parts.value.d + 'j ' : ''}${pad(parts.value.h)}:${pad(parts.value.m)}:${pad(parts.value.s)}` : '--:--:--'))
const countdownTitle = computed(() => {
  if (!ready.value) return tr('ouvre bientôt.', 'opens soon.')
  if (parts.value.d >= 2) return tr('ouvre dans ' + parts.value.d + ' jours.', 'opens in ' + parts.value.d + ' days.')
  const sameDay = new Date(target.value).toDateString() === new Date(now.value).toDateString()
  return sameDay ? tr('ouvre aujourd\'hui.', 'opens today.') : tr('ouvre demain.', 'opens tomorrow.')
})

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  now.value = Date.now()
  ready.value = true
  timer = setInterval(() => {
    now.value = Date.now()
    // À zéro : le serveur ouvre le site, on recharge pour entrer
    if (now.value >= target.value + 1500) { if (timer) clearInterval(timer); window.location.reload() }
  }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

const loc = computed(() => (locale.value === 'en' ? 'en-GB' : 'fr-FR'))
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => (iso ? new Date(iso).toLocaleString(loc.value, opts) : '')
const openLabel = computed(() => cap(fmt(props.launchAt, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })))
const openShort = computed(() => fmt(props.launchAt, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).toUpperCase())
const startLabel = computed(() => (props.launchFrom ? cap(fmt(props.launchFrom, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })) : ''))
function cap(s: string) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s }
const progress = computed(() => {
  const from = Date.parse(props.launchFrom || '')
  if (!ready.value || !Number.isFinite(from) || target.value <= from) return 4
  return Math.min(98, Math.max(3, ((now.value - from) / (target.value - from)) * 100))
})
const message = computed(() => props.message || tr('Des assets premium, vérifiés un par un, prêts à déployer.', 'Premium assets, verified one by one, ready to deploy.'))

// ─── Contenu de la boutique (mêmes données que l'accueil) ───
const { data: boot } = await useFetch<any>('/api/bootstrap', { key: 'launch-bootstrap', lazy: true })
const products = computed<any[]>(() => ((boot.value?.trending || []).filter((p: any) => p?.thumbnail)))
const hero = computed(() => products.value.slice(0, 3))
const programme = computed(() => products.value.slice(0, 5))
const total = computed(() => boot.value?.totalProducts || products.value.length || '')
const counts = computed(() => (boot.value?.categories || [])
  .filter((c: any) => c.slug !== '3d-import' && Number(c.productCount) > 0)
  .sort((a: any, b: any) => Number(b.productCount) - Number(a.productCount))
  .slice(0, 3)
  .map((c: any) => ({ slug: c.slug, name: c.name, count: Number(c.productCount) })))
const partners = computed(() => {
  const cfg = boot.value?.landingConfig || []
  const items = ['featured_collab', 'featured_comm'].flatMap((k) => cfg.find((x: any) => x.section_key === k)?.metadata?.items || [])
  return items.filter((i: any) => i?.image && i?.name).slice(0, 8)
})
const pTitle = (p: any) => (locale.value === 'en' && p.titleEn) || p.title

// ─── Ajouter au calendrier (fichier .ics) ───
function addToCalendar() {
  const d = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GSA Store//Ouverture//FR', 'BEGIN:VEVENT',
    `UID:gsa-opening-${target.value}@gsa-store.fr`, `DTSTAMP:${d(Date.now())}`, `DTSTART:${d(target.value)}`, `DTEND:${d(target.value + 3600000)}`,
    'SUMMARY:Ouverture de GSA Store', 'URL:https://gsa-store.fr', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = 'ouverture-gsa-store.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
</script>

<style scoped>
.launch { position: fixed; inset: 0; z-index: 9999; overflow-y: auto; overflow-x: hidden; background: #07090f; color: #f1f3f9; font-family: 'Inter', system-ui, sans-serif; }
.tick { font-variant-numeric: tabular-nums; }
.l-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 20px; padding: 10px 16px; background: linear-gradient(90deg, #2b2466, #1d3a7a); border-bottom: 1px solid rgba(255,255,255,.1); font-size: .85rem; font-weight: 600; }
.l-live { display: inline-flex; align-items: center; gap: 8px; }
.l-live i, .l-chip i { width: 8px; height: 8px; border-radius: 50%; background: #75cbb0; box-shadow: 0 0 10px #75cbb0; }
.l-banner b { color: #fff; font-weight: 800; }
.l-banner-date { color: #b9c4ee; font-weight: 500; }
.l-banner-link { color: #fff; text-decoration: underline; text-underline-offset: 3px; }
.l-nav { width: min(100% - 32px, 1280px); height: 84px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; }
.l-brand { display: flex; align-items: center; gap: 12px; }
.l-brand img { height: 44px; width: auto; }
.l-brand small { padding-left: 12px; border-left: 1px solid rgba(255,255,255,.14); color: #8a92a3; font-size: .56rem; font-weight: 700; letter-spacing: .18em; }
.l-ghost { display: inline-flex; align-items: center; color: #e8ecf7; border: 1px solid rgba(255,255,255,.14); border-radius: 10px; padding: 10px 16px; font-size: .85rem; font-weight: 600; text-decoration: none; background: transparent; cursor: pointer; font-family: inherit; transition: background-color .15s, border-color .15s; }
.l-ghost:hover { background: rgba(255,255,255,.06); border-color: rgba(255,255,255,.28); }
.l-btn { min-height: 54px; padding: 0 26px; font-size: .95rem; border-radius: 12px; }
.l-primary { display: inline-flex; align-items: center; justify-content: center; min-height: 54px; padding: 0 26px; border-radius: 12px; background: #f1f3f9; color: #07090f; font-size: .95rem; font-weight: 700; text-decoration: none; transition: background-color .15s; }
.l-primary:hover { background: #fff; }

.l-hero { position: relative; width: min(100% - 32px, 1280px); margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 56px; padding: 24px 0 80px; }
.l-glow { position: absolute; left: 30%; top: -60px; width: 1100px; height: 720px; background: radial-gradient(ellipse at center, rgba(98,88,240,.28), transparent 62%); pointer-events: none; }
.l-hero-copy { position: relative; flex: 1.1 1 520px; min-width: 0; }
.l-chip { display: inline-flex; align-items: center; gap: 10px; padding: 8px 16px; border-radius: 999px; border: 1px solid rgba(117,203,176,.3); background: rgba(117,203,176,.07); color: #8fe0c6; font-size: .75rem; font-weight: 700; letter-spacing: .08em; }
.l-hero h1 { margin: 26px 0 0; font-size: clamp(2.8rem, 6.4vw, 5.75rem); line-height: .97; letter-spacing: -.07em; font-weight: 750; }
.l-hero h1 span { background: linear-gradient(100deg, #c0cdff 0%, #9382ff 49%, #75a8ff 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: #9aaeff; }
.l-desc { margin: 26px 0 0; max-width: 500px; color: #9da5b4; font-size: 1.06rem; line-height: 1.75; }
.l-clock { margin-top: 38px; display: flex; align-items: flex-start; gap: 10px; }
.l-cell { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.l-cell span { font-size: .62rem; letter-spacing: .16em; color: #6f788a; font-weight: 700; }
.l-num { width: clamp(76px, 8.4vw, 120px); height: clamp(72px, 7.8vw, 112px); border-radius: 18px; border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.04); display: flex; align-items: center; justify-content: center; font-size: clamp(2.4rem, 4.4vw, 3.9rem); font-weight: 700; letter-spacing: -.05em; }
.l-sec { border-color: rgba(151,135,255,.5); background: rgba(151,135,255,.09); color: #c3b8ff; box-shadow: 0 0 40px rgba(151,135,255,.18); }
.l-sep { font-size: 2.6rem; color: #3a4259; line-height: clamp(72px, 7.8vw, 112px); font-weight: 600; }
.l-actions { margin-top: 36px; display: flex; flex-wrap: wrap; gap: 12px; }

.l-collage { position: relative; flex: 1 1 420px; min-width: 0; height: 600px; }
.l-card { position: absolute; margin: 0; border-radius: 22px; overflow: hidden; border: 1px solid rgba(255,255,255,.14); box-shadow: 0 30px 80px rgba(0,0,0,.55); background: #0e111b; }
.l-card img { display: block; width: 100%; aspect-ratio: 16 / 11; object-fit: cover; }
.l-card figcaption { display: flex; justify-content: space-between; gap: 8px; padding: 13px 18px; font-size: .88rem; }
.l-card figcaption span { color: #9da5b4; }
.l-card.c0 { left: 8%; top: 2%; width: 78%; transform: rotate(-4deg); }
.l-card.c1 { right: 0; top: 30%; width: 70%; transform: rotate(3deg); }
.l-card.c2 { left: 0; bottom: 0; width: 62%; transform: rotate(-2deg); }
.l-stamp { position: absolute; right: 6%; bottom: 4%; padding: 12px 16px; border-radius: 12px; border: 1px solid rgba(255,255,255,.14); background: rgba(10,12,20,.92); font-size: .72rem; font-weight: 700; letter-spacing: .08em; }

.l-wrap { width: min(100% - 32px, 1280px); margin: 0 auto; }
.l-section { padding-top: 112px; }
.l-timeline { box-sizing: border-box; padding: 36px 40px; border-radius: 20px; border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.025); }
.l-track { position: relative; height: 8px; border-radius: 4px; background: rgba(255,255,255,.08); }
.l-fill { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #9382ff, #75a8ff); transition: width .6s; }
.l-dot { position: absolute; top: -5px; width: 18px; height: 18px; border-radius: 50%; border: 3px solid #07090f; }
.l-start { left: 0; background: #9382ff; }
.l-end { right: 0; background: #2a3050; }
.l-now { top: -7px; width: 22px; height: 22px; background: #fff; border: 4px solid #9382ff; box-shadow: 0 0 20px rgba(147,130,255,.7); transform: translateX(-50%); }
.l-tl-labels { display: flex; justify-content: space-between; gap: 12px; margin-top: 22px; font-size: .9rem; }
.l-tl-labels strong, .l-tl-labels span { display: block; }
.l-tl-labels span { color: #7b8396; margin-top: 4px; font-size: .82rem; }
.l-c { text-align: center; } .l-r { text-align: right; } .l-accent { color: #c3b8ff; }

.l-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 32px; }
.l-head small, .l-partners small { color: #929bad; font-size: .7rem; font-weight: 700; letter-spacing: .16em; }
.l-head h2 { margin: 10px 0 0; font-size: clamp(2rem, 3.6vw, 2.75rem); letter-spacing: -.05em; font-weight: 750; line-height: 1.05; }
.l-head p { margin: 0; max-width: 340px; color: #9da5b4; font-size: .95rem; line-height: 1.7; }
.l-bento { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 220px; gap: 16px; }
.l-tile { position: relative; margin: 0; border-radius: 20px; overflow: hidden; border: 1px solid rgba(255,255,255,.1); }
.l-tile.big { grid-column: span 2; grid-row: span 2; }
.l-tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.l-tile::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 58%; background: linear-gradient(to top, #07090f 5%, rgba(7,9,15,0)); }
.l-tile figcaption { position: absolute; z-index: 1; left: 18px; right: 18px; bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 8px; }
.l-tile b { display: block; font-size: 1rem; font-weight: 700; }
.l-tile.big b { font-size: 1.6rem; letter-spacing: -.03em; }
.l-tile figcaption span { display: block; color: #aab2c4; font-size: .85rem; margin-top: 4px; }
.l-tile em { font-style: normal; font-weight: 700; font-size: .95rem; }
.l-tile.big em { font-size: 1.35rem; }
.l-stats { grid-column: span 2; display: flex; align-items: center; gap: 40px; padding: 28px; border-radius: 20px; border: 1px solid rgba(255,255,255,.1); background: linear-gradient(120deg, rgba(98,88,240,.18), rgba(60,100,220,.1)); box-sizing: border-box; }
.l-stats b { display: block; font-size: 3rem; font-weight: 700; letter-spacing: -.05em; line-height: 1; }
.l-stats span { color: #aab2c4; font-size: .82rem; }

.l-why { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.l-why > div { padding: 32px; border-radius: 20px; border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.025); }
.l-why h3 { margin: 20px 0 8px; font-size: 1.25rem; font-weight: 700; letter-spacing: -.02em; }
.l-why p { margin: 0; color: #9da5b4; font-size: .95rem; line-height: 1.7; }

.l-partners { text-align: center; }
.l-logos { margin-top: 28px; display: flex; flex-wrap: wrap; justify-content: center; gap: 28px; }
.l-logos > div { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.l-logos img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 1px solid rgba(255,255,255,.12); }
.l-logos span { font-size: .82rem; font-weight: 600; }

.l-final { box-sizing: border-box; border-radius: 28px; padding: 56px; background: radial-gradient(ellipse at 80% 0%, rgba(98,88,240,.35), transparent 60%), #0d1020; border: 1px solid rgba(147,130,255,.25); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 36px; }
.l-final h2 { margin: 0; font-size: clamp(2rem, 3.8vw, 2.9rem); letter-spacing: -.05em; font-weight: 750; line-height: 1.05; }
.l-final p { margin: 14px 0 26px; max-width: 460px; color: #a9b1c4; line-height: 1.7; }
.l-mini { display: flex; gap: 10px; }
.l-mini div { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.l-mini b { width: 84px; height: 80px; border-radius: 14px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.05); display: flex; align-items: center; justify-content: center; font-size: 2.6rem; font-weight: 700; }
.l-mini .l-sec { border-color: rgba(151,135,255,.5); background: rgba(151,135,255,.1); color: #c3b8ff; box-shadow: none; }
.l-mini span { font-size: .56rem; letter-spacing: .14em; color: #7b8396; font-weight: 700; }
.l-foot { width: min(100% - 32px, 1280px); margin: 96px auto 0; padding: 28px 0 40px; border-top: 1px solid rgba(255,255,255,.08); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; font-size: .85rem; color: #6f788a; }

@media (max-width: 900px) {
  .l-hero { gap: 40px; padding-bottom: 56px; }
  .l-collage { height: 480px; }
  .l-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 180px; }
  .l-tile.big { grid-column: span 2; grid-row: span 1; }
  .l-stats { grid-column: span 2; gap: 24px; }
  .l-why { grid-template-columns: 1fr; }
  .l-section { padding-top: 72px; }
  .l-final { padding: 32px 24px; }
  .l-timeline { padding: 28px 20px; }
}
@media (max-width: 520px) {
  .l-banner-date { display: none; }
  .l-clock { gap: 6px; }
  .l-sep { font-size: 1.8rem; }
  .l-num { width: 72px; height: 76px; border-radius: 14px; }
  .l-mini b { width: 64px; height: 64px; font-size: 1.9rem; }
  .l-collage { height: 400px; }
  .l-tl-labels { font-size: .78rem; }
}
@media (prefers-reduced-motion: reduce) { .l-fill { transition: none; } }
</style>
