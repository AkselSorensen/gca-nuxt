// Affichage d'un prix : « Gratuit » / « Free » pour 0 €, sinon 12.50€
export function fmtPrice(value: any, en = false): string {
  const n = Number(value || 0)
  if (n === 0) return en ? 'Free' : 'Gratuit'
  return n.toFixed(2) + '€'
}
