// GET /api/landing-image/:key/:idx(.ext) - image d'un élément de la page d'accueil (collaborateurs / communautés).
// L'extension (.jpg, .png…) permet à Cloudflare de la garder en cache ; ?v=<taille> change dès que l'image change.
import { defineEventHandler, getRouterParam, setResponseHeader, createError } from 'h3'
import { getLandingImage } from '../../../utils/landingImages'

export default defineEventHandler(async (event) => {
  const key = String(getRouterParam(event, 'key') || '')
  const idx = Number(String(getRouterParam(event, 'idx') || '').replace(/\.[a-z0-9]+$/i, ''))
  if (!key || !Number.isInteger(idx) || idx < 0) throw createError({ statusCode: 400, statusMessage: 'Bad request' })

  const img = await getLandingImage(key, idx)
  if (!img) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  setResponseHeader(event, 'Content-Type', img.type)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setResponseHeader(event, 'Content-Length', String(img.buf.length))
  return img.buf
})
