// Logos de l'accueil (collaborateurs / communautés) stockés en base64 dans admin_landing_config.
// Avant : chaque logo relisait TOUTE la section (toutes les images, ~300-500 Ko) dans la base puis la décodait.
// Maintenant : la base n'envoie que l'image demandée, une seule fois ; ensuite elle sort de la mémoire.
import { query } from '../services/db'

type Img = { buf: Buffer; type: string }
const cache = new Map<string, Img>()

export function clearLandingImages() { cache.clear() }

export const extForMime = (mime: string) => ({ 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' } as Record<string, string>)[mime] || 'img'

export async function getLandingImage(key: string, idx: number): Promise<Img | null> {
  const k = `${key}/${idx}`
  const hit = cache.get(k)
  if (hit) return hit
  // Extraction côté base : une seule image traverse le réseau, pas toute la section
  const r = await query("SELECT metadata->'items'->($2::int)->>'image' AS image FROM admin_landing_config WHERE section_key = $1", [key, idx])
  const image = String(r.rows[0]?.image || '')
  const m = image.match(/^data:([^;,]+);base64,(.*)$/s)
  if (!m) return null
  const img = { buf: Buffer.from(m[2], 'base64'), type: m[1] }
  if (cache.size > 200) cache.delete(cache.keys().next().value as string)
  cache.set(k, img)
  return img
}
