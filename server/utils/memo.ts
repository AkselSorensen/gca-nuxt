// Petit cache mémoire à durée courte pour les listes publiques (évite de refaire la même requête SQL
// à chaque visiteur). Vidé par purgeRouteCache() dès qu'un admin modifie un produit.
const store = new Map<string, { at: number; value: any }>()
const inflight = new Map<string, Promise<any>>()

// staleFactor : combien de fois la durée on peut servir une valeur périmée pendant qu'elle se recalcule (1 = jamais)
export async function memo<T>(key: string, ttlMs: number, load: () => Promise<T>, staleFactor = 20): Promise<T> {
  const hit = store.get(key)
  const age = hit ? Date.now() - hit.at : Infinity
  if (hit && age < ttlMs) return hit.value as T
  const pending = inflight.get(key)
  // Valeur un peu périmée : on la sert tout de suite et on la recalcule en arrière-plan (personne n'attend le recalcul)
  if (hit && age < ttlMs * staleFactor) {
    if (!pending) {
      const bg = load().then((value) => { store.set(key, { at: Date.now(), value }) }).catch(() => {}).finally(() => { inflight.delete(key) })
      inflight.set(key, bg as Promise<any>)
    }
    return hit.value as T
  }
  if (pending) return pending as Promise<T>
  const p = load().then((value) => {
    store.set(key, { at: Date.now(), value })
    if (store.size > 200) store.delete(store.keys().next().value as string)
    return value
  }).finally(() => { inflight.delete(key) })
  inflight.set(key, p)
  return p
}

export function clearMemo() { store.clear() }
