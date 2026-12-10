// Logos de l'accueil : sortis de la base (base64) vers R2. La base ne garde plus qu'une adresse courte
// (/api/landing-asset/<section>/<empreinte>.webp) ; l'image est lue une fois sur R2 puis servie depuis la mémoire.
import { createHash } from 'node:crypto'
import { r2Client, PutObjectCommand, GetObjectCommand, R2_BUCKET } from '../services/r2'
import { shrinkDataUri, shrinkLandingMetadata } from './shrinkImage'
import { extForMime } from './landingImages'

let sharpMod: any
async function getSharp() {
  if (sharpMod === undefined) { try { sharpMod = (await import('sharp')).default } catch { sharpMod = null } }
  return sharpMod
}

const SAFE = /^[a-z0-9_-]{1,40}$/i

// Envoie une image data: sur R2 et renvoie son adresse publique sur le site (ou l'image d'origine si impossible)
export async function dataUriToR2(section: string, dataUri: string): Promise<string> {
  if (!r2Client || !SAFE.test(section)) return shrinkDataUri(dataUri)
  const m = String(dataUri).match(/^data:([^;,]+);base64,(.*)$/s)
  if (!m) return dataUri
  let buf = Buffer.from(m[2], 'base64')
  let mime = m[1]
  // Logos affichés en ~100 px : WebP 320 px max (animation des GIF conservée)
  const sharp = await getSharp()
  if (sharp && mime !== 'image/svg+xml') {
    try {
      const out: Buffer = await sharp(buf, { animated: true, failOn: 'none' })
        .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 }).toBuffer()
      if (out.length < buf.length) { buf = out; mime = 'image/webp' }
    } catch { /* on garde l'original */ }
  }
  const ext = extForMime(mime)
  const name = createHash('sha1').update(buf).digest('hex').slice(0, 20) + '.' + ext
  await r2Client.send(new PutObjectCommand({
    Bucket: R2_BUCKET, Key: `landing/${section}/${name}`, Body: buf, ContentType: mime,
    CacheControl: 'public, max-age=31536000, immutable',
  }))
  return `/api/landing-asset/${section}/${name}`
}

// Convertit tous les logos base64 d'une config ({ items: [{ name, image }] }) en adresses R2
export async function landingMetadataToR2(section: string, metadata: any): Promise<{ metadata: any; changed: number }> {
  if (!metadata || !Array.isArray(metadata.items)) return { metadata, changed: 0 }
  if (!r2Client) return shrinkLandingMetadata(metadata)
  let changed = 0
  const items = []
  for (const it of metadata.items) {
    if (it && typeof it.image === 'string' && it.image.startsWith('data:')) {
      items.push({ ...it, image: await dataUriToR2(section, it.image) })
      changed++
    } else items.push(it)
  }
  return { metadata: { ...metadata, items }, changed }
}

// Lecture (avec mémoire) d'un logo stocké sur R2
type Img = { buf: Buffer; type: string }
const cache = new Map<string, Img>()
export async function readLandingAsset(section: string, file: string): Promise<Img | null> {
  if (!r2Client || !SAFE.test(section) || !/^[a-f0-9]{20}\.[a-z0-9]{2,5}$/.test(file)) return null
  const k = `${section}/${file}`
  const hit = cache.get(k)
  if (hit) return hit
  try {
    const obj = await r2Client.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: `landing/${k}` }))
    const img = { buf: Buffer.from(await obj.Body!.transformToByteArray()), type: obj.ContentType || 'image/webp' }
    if (cache.size > 300) cache.delete(cache.keys().next().value as string)
    cache.set(k, img)
    return img
  } catch { return null }
}
