// Réduit une image base64 (data:...) trop lourde en WebP compact. Les logos de l'accueil s'affichent en ~100 px :
// 320 px suffisent largement (écrans haute densité compris). Les GIF animés gardent leur animation.
const LIMIT = 200_000 // au-delà (longueur base64), on réduit

let sharpMod: any
async function getSharp() {
  if (sharpMod === undefined) { try { sharpMod = (await import('sharp')).default } catch { sharpMod = null } }
  return sharpMod
}

export async function shrinkDataUri(uri: string): Promise<string> {
  if (typeof uri !== 'string' || uri.length <= LIMIT) return uri
  const m = uri.match(/^data:([^;,]+);base64,(.*)$/s)
  if (!m) return uri
  const sharp = await getSharp()
  if (!sharp) return uri
  try {
    const out: Buffer = await sharp(Buffer.from(m[2], 'base64'), { animated: true, failOn: 'none' })
      .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer()
    const next = 'data:image/webp;base64,' + out.toString('base64')
    return next.length < uri.length ? next : uri
  } catch (e: any) {
    console.warn('[logos] réduction impossible :', e?.message || e)
    return uri
  }
}

// Réduit toutes les images trop lourdes d'une config d'accueil ({ items: [{ name, image }] })
export async function shrinkLandingMetadata(metadata: any): Promise<{ metadata: any; changed: number }> {
  if (!metadata || !Array.isArray(metadata.items)) return { metadata, changed: 0 }
  let changed = 0
  const items = []
  for (const it of metadata.items) {
    if (it && typeof it.image === 'string' && it.image.length > LIMIT) {
      const image = await shrinkDataUri(it.image)
      if (image !== it.image) changed++
      items.push({ ...it, image })
    } else items.push(it)
  }
  return { metadata: { ...metadata, items }, changed }
}
