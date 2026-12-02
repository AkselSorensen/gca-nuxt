// POST /api/checkout/claim-free - « achat » d'un produit gratuit : commande validée sans paiement, le fichier arrive dans Mes téléchargements.
import { defineEventHandler, readBody, createError } from 'h3'
import { randomUUID } from 'node:crypto'
import { requireUser } from '../../utils/auth'
import { query } from '../../services/db'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireUser(event)
    const { slug } = await readBody(event)
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'Slug du produit requis' })

    const prod = await query('SELECT id, seller_id, price FROM products WHERE slug = $1 AND is_hidden = FALSE', [slug])
    if (!prod.rowCount) throw createError({ statusCode: 404, statusMessage: 'Produit introuvable' })
    const product = prod.rows[0]
    // Jamais de contournement : seul un produit à 0 € peut être pris sans payer
    if (Number(product.price) !== 0) throw createError({ statusCode: 400, statusMessage: "Ce produit n'est pas gratuit." })
    if (Number(product.seller_id) === Number(user.id)) {
      throw createError({ statusCode: 400, statusMessage: 'Vous ne pouvez pas acheter vos propres produits.' })
    }

    const owned = await query(
      `SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = $1 AND o.user_id = $2 AND o.status = 'completed' LIMIT 1`,
      [product.id, user.id]
    )
    if (owned.rowCount) return { ok: true, alreadyOwned: true }

    const order = await query(
      `INSERT INTO orders (user_id, stripe_session_id, total_amount, subtotal_amount, discount_amount, status)
       VALUES ($1, $2, 0, 0, 0, 'completed') RETURNING id`,
      [user.id, 'free_' + randomUUID()]
    )
    await query(
      `INSERT INTO order_items (order_id, product_id, seller_id, price, quantity, customer_email, platform_fee_percent, platform_fee_amount, seller_net_amount)
       VALUES ($1, $2, $3, 0, 1, $4, 0, 0, 0)`,
      [order.rows[0].id, product.id, product.seller_id, user.email || null]
    )
    return { ok: true, orderId: order.rows[0].id }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('Claim-free error:', error)
    throw createError({ statusCode: 500, statusMessage: "Impossible d'ajouter ce produit gratuit" })
  }
})
