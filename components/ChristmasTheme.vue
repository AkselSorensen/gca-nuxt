<template>
  <div v-if="siteActive" class="noel-layer" aria-hidden="false">
    <template v-if="on">
      <div class="noel-garland" aria-hidden="true"></div>
      <div class="noel-snow" aria-hidden="true">
        <i v-for="n in 28" :key="n" class="flake" :style="flakeStyle(n)"></i>
      </div>
    </template>
    <button type="button" class="noel-pill" :class="{ off: !on }" :aria-pressed="on" :aria-label="on ? tr('Désactiver le thème de Noël', 'Turn off the Christmas theme') : tr('Activer le thème de Noël', 'Turn on the Christmas theme')" @click="toggle">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M4.5 7l15 10M19.5 7l-15 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/></svg>
      <span v-if="on && daysLeft !== null">{{ daysLeft === 0 ? tr('Joyeux Noël', 'Merry Christmas') : tr('Noël dans ' + daysLeft + (daysLeft > 1 ? ' jours' : ' jour'), daysLeft + (daysLeft > 1 ? ' days' : ' day') + ' to Christmas') }}</span>
      <span v-else-if="on">{{ tr('Joyeuses fêtes', 'Happy holidays') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
const { tr } = useLang()
const { siteActive, on, daysLeft, toggle } = useNoel()

// Flocons : valeurs déterministes (identiques serveur et navigateur, pas de Math.random)
function flakeStyle(n: number) {
  const left = (n * 37) % 100
  const size = 3 + (n * 7) % 5
  const dur = 14 + (n * 5) % 12
  const delay = -((n * 3) % dur)
  const drift = ((n * 11) % 40) - 20
  return { left: left + '%', width: size + 'px', height: size + 'px', animationDuration: dur + 's', animationDelay: delay + 's', '--drift': drift + 'px', opacity: String(0.45 + (n % 4) * 0.12) } as any
}
</script>

<style>
/* ── Thème de Noël (global : s'applique via .site-shell.noel) ── */
.noel-layer { pointer-events: none; }

/* Guirlande sous l'en-tête (64 px + 1 px de bordure) */
.noel-garland {
  position: fixed; top: 65px; left: 0; right: 0; height: 30px; z-index: 99; pointer-events: none;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='30'%3E%3Cpath d='M0 3Q40 24 80 3' fill='none' stroke='%231c2b22' stroke-width='1.5'/%3E%3C/svg%3E") repeat-x 0 0 / 80px 30px;
}
.noel-garland::before, .noel-garland::after { content: ''; position: absolute; inset: 0; }
.noel-garland::before {
  background:
    radial-gradient(circle 5px at 40px 14px, #ff4d57 0, #ff4d57 3px, rgba(255,77,87,.35) 5px, transparent 6px),
    radial-gradient(circle 5px at 200px 14px, #3ddc84 0, #3ddc84 3px, rgba(61,220,132,.35) 5px, transparent 6px);
  background-size: 320px 30px; background-repeat: repeat-x;
  animation: noel-blink-a 2.4s ease-in-out infinite;
}
.noel-garland::after {
  background:
    radial-gradient(circle 5px at 120px 14px, #ffcc4d 0, #ffcc4d 3px, rgba(255,204,77,.35) 5px, transparent 6px),
    radial-gradient(circle 5px at 280px 14px, #f2f6ff 0, #f2f6ff 3px, rgba(242,246,255,.3) 5px, transparent 6px);
  background-size: 320px 30px; background-repeat: repeat-x;
  animation: noel-blink-b 2.4s ease-in-out infinite;
}
@keyframes noel-blink-a { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
@keyframes noel-blink-b { 0%, 100% { opacity: .35 } 50% { opacity: 1 } }

/* Flocons : peu nombreux, transform seulement (GPU) */
.noel-snow { position: fixed; inset: 0; z-index: 90; pointer-events: none; overflow: hidden; }
.noel-snow .flake {
  position: absolute; top: -12px; border-radius: 50%; background: #f4f8ff; box-shadow: 0 0 4px rgba(255,255,255,.6);
  animation-name: noel-fall; animation-timing-function: linear; animation-iteration-count: infinite; will-change: transform;
}
@keyframes noel-fall { from { transform: translate3d(0, 0, 0) } to { transform: translate3d(var(--drift, 0px), 110vh, 0) } }
@media (max-width: 700px) { .noel-snow .flake:nth-child(n+13) { display: none } }
@media (prefers-reduced-motion: reduce) {
  .noel-snow { display: none }
  .noel-garland::before, .noel-garland::after { animation: none; opacity: 1 }
}

/* Pastille compte à rebours / interrupteur */
.noel-pill {
  position: fixed; right: 16px; bottom: 16px; z-index: 120; pointer-events: auto;
  display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px;
  border-radius: 999px; border: 1px solid rgba(255,255,255,.14); background: rgba(17,23,31,.92);
  color: #eef3fb; font-size: .82rem; font-weight: 600; cursor: pointer; font-family: inherit;
  transition: background-color .15s, border-color .15s;
}
.noel-pill:hover { background: rgba(26,37,51,.98); border-color: rgba(255,255,255,.28); }
.noel-pill svg { color: #ff6b73 }
.noel-pill.off { padding: 0 12px; opacity: .8 }
.noel-pill.off svg { color: #9fb2cc }

/* Palette de fêtes : rouge chaud, vert sapin, or */
.site-shell.noel {
  --primary: #e5484d; --primary-glow: rgba(229,72,77,.16); --accent: #1f9d63;
  background: radial-gradient(ellipse at top right, rgba(229,72,77,0.09), transparent 50%),
              radial-gradient(ellipse at bottom left, rgba(31,157,99,0.07), transparent 50%), var(--bg);
}
.site-shell.noel .hero-title .accent { background: linear-gradient(135deg, #ff6b73 0%, #ffcc4d 55%, #3ddc84 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.site-shell.noel .hero-badge { border-color: rgba(229,72,77,.3); background: rgba(229,72,77,.08); color: #ff7a82; }
.site-shell.noel .hero-badge svg { color: #ffcc4d; }
.site-shell.noel .site-header { border-bottom-color: rgba(229,72,77,.25); }

/* Neige posée sur le bord haut des cartes produit */
.site-shell.noel .product-card { position: relative; }
.site-shell.noel .product-card::before {
  content: ''; position: absolute; left: 0; right: 0; top: 0; height: 12px; z-index: 3; pointer-events: none;
  background:
    radial-gradient(circle 7px at 50% 0, #f4f8ff 96%, transparent) 0 0 / 26px 12px repeat-x,
    radial-gradient(circle 5px at 50% 0, #f4f8ff 96%, transparent) 13px 0 / 26px 9px repeat-x;
  border-radius: inherit; border-bottom-left-radius: 0; border-bottom-right-radius: 0;
}

/* Message de fêtes en pied de page */
.noel-footer-msg { color: #ff7a82; font-size: .85rem; font-weight: 600; margin: 0 0 6px; }
</style>
