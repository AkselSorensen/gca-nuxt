// GET /api/landing-asset/:section/:file - logo de l'accueil stocké sur R2 (nom = empreinte du contenu : cache permanent)
import { defineEventHandler, getRouterParam, setResponseHeader, createError } from 'h3'
import { readLandingAsset } from '../../../utils/landingAssets'

export default defineEventHandler(async (event) => {
  const img = await readLandingAsset(String(getRouterParam(event, 'section') || ''), String(getRouterParam(event, 'file') || ''))
  if (!img) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  setResponseHeader(event, 'Content-Type', img.type)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setResponseHeader(event, 'Content-Length', String(img.buf.length))
  return img.buf
})
