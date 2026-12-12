// GET /api/products/:slug - détail + owned (réplique du monolithe Express)
// Cache PRIVÉ 30s (jamais de cache CDN partagé : le flag owned est par utilisateur)
import { defineEventHandler, getRouterParam, getQuery, createError, setResponseHeader } from 'h3'
import { query } from '../../services/db'
import { getProductPublic, productForUser } from '../../services/products'
import { getSessionUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, max-age=30')
  try {
    const slug = getRouterParam(event, 'slug') || ''
    // Session et produit chargés en parallèle
    const [sessionUser, base] = await Promise.all([getSessionUser(event), getProductPublic(slug, Boolean(getQuery(event)._t))])
    const product: any = base ? productForUser(base, sessionUser?.id || null) : null

    if (!product) {
      throw createError({ statusCode: 404, statusMessage: 'Product not found' })
    }

    // Compteur de vues : en arrière-plan (on n'attend pas) et sans toucher à updated_at
    query('UPDATE products SET views = views + 1 WHERE id = $1', [product.id]).catch(() => {})
    product.views += 1

    // Indique si l'utilisateur connecté possède déjà ce produit (pour éviter le rachat)
    let owned = false
    if (sessionUser?.id) {
      const ownedResult = await query(
        `SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = $1 AND o.user_id = $2 AND o.status = 'completed' LIMIT 1`,
        [product.id, sessionUser.id]
      )
      owned = ownedResult.rowCount > 0
    }

    return { ...product, owned }
  } catch (error: any) {
    if (error?.statusCode === 404) throw error
    console.error('Product detail error:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to fetch product' })
  }
})
