// GET /api/admin/seller-history - historique de toutes les demandes vendeur (avec acceptation du contrat)
import { defineEventHandler, createError } from 'h3'
import { requireAdmin } from '../../utils/auth'
import { query } from '../../services/db'
import { ensureSellerHistory } from '../../services/sellerHistory'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  try {
    await ensureSellerHistory()
    const result = await query(
      `SELECT r.id, r.user_id AS "userId", r.email, r.display_name AS "displayName", r.shop_name AS "shopName",
              r.description, r.discord_tag AS "discordTag", r.status,
              r.terms_accepted AS "termsAccepted", r.terms_accepted_at AS "termsAcceptedAt", r.terms_version AS "termsVersion",
              r.source, r.ip, r.user_agent AS "userAgent",
              r.requested_at AS "requestedAt", r.decided_at AS "decidedAt", r.decided_by_name AS "decidedBy",
              u.slug AS "slug", u.role AS "currentRole"
       FROM seller_requests r
       LEFT JOIN users u ON u.id = r.user_id
       ORDER BY r.requested_at DESC, r.id DESC
       LIMIT 500`
    )
    return { items: result.rows }
  } catch (error: any) {
    if (error?.statusCode) throw error
    console.error('Seller history error:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to fetch seller history' })
  }
})
