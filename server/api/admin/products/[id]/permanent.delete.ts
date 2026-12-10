// DELETE /api/admin/products/:id/permanent - suppression DÉFINITIVE d'un article masqué.
// Refusée si l'article a déjà été acheté : ses acheteurs doivent garder leurs fichiers et leurs factures
// (il reste alors masqué). Sinon : la fiche, ses images, ses fichiers (base + R2), avis et traductions disparaissent.
import { defineEventHandler, getRouterParam, createError } from 'h3'
import { requireAdmin } from '../../../../utils/auth'
import { pool } from '../../../../services/db'
import { r2Client, DeleteObjectCommand, R2_BUCKET } from '../../../../services/r2'
import { VARIANT_WIDTHS } from '../../../../utils/mediaVariants'
import { purgeRouteCache } from '../../../../utils/cache'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const productId = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(productId) || productId <= 0) throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide' })

  const client = await pool.connect()
  let keys: string[] = []
  let title = ''
  try {
    const prod = await client.query('SELECT id, title, is_hidden FROM products WHERE id = $1', [productId])
    if (!prod.rowCount) throw createError({ statusCode: 404, statusMessage: 'Article introuvable' })
    title = prod.rows[0].title
    if (!prod.rows[0].is_hidden) throw createError({ statusCode: 400, statusMessage: 'Masquez d’abord l’article avant de le supprimer définitivement' })

    const sold = await client.query('SELECT COUNT(*)::int AS n FROM order_items WHERE product_id = $1', [productId])
    const n = sold.rows[0]?.n || 0
    if (n > 0) {
      throw createError({ statusCode: 409, statusMessage: `Cet article a été acheté ${n} fois : il reste masqué pour que les acheteurs gardent leurs fichiers et leurs factures` })
    }

    // Fichiers sur R2 à effacer après la suppression en base
    const media = await client.query('SELECT storage_path FROM product_media WHERE product_id = $1 AND storage_path IS NOT NULL', [productId])
    const files = await client.query('SELECT storage_path FROM product_files WHERE product_id = $1 AND storage_path IS NOT NULL', [productId])
    for (const r of media.rows) { keys.push(r.storage_path); for (const w of VARIANT_WIDTHS) keys.push(`${r.storage_path}.w${w}.webp`) }
    for (const r of files.rows) keys.push(r.storage_path)

    await client.query('BEGIN')
    // Tables liées sans suppression en cascade (ignorées si elles n'existent pas)
    for (const sql of ['DELETE FROM product_categories WHERE product_id = $1', 'DELETE FROM product_translations WHERE product_id = $1']) {
      await client.query('SAVEPOINT s')
      try { await client.query(sql, [productId]); await client.query('RELEASE SAVEPOINT s') } catch { await client.query('ROLLBACK TO SAVEPOINT s') }
    }
    // Images, fichiers, avis et paniers partent en cascade
    await client.query('DELETE FROM products WHERE id = $1', [productId])
    await client.query('COMMIT')
  } catch (error: any) {
    try { await client.query('ROLLBACK') } catch { /* rien en cours */ }
    if (error?.statusCode) throw error
    console.error('Suppression définitive impossible :', error)
    throw createError({ statusCode: 500, statusMessage: 'Suppression impossible' })
  } finally {
    client.release()
  }

  // Ménage sur R2 (au mieux : un fichier déjà absent n'est pas une erreur)
  let removed = 0
  if (r2Client) {
    for (const Key of keys) {
      try { await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key })); removed++ } catch { /* ignoré */ }
    }
  }
  await purgeRouteCache()
  console.log(`[admin] article « ${title} » (#${productId}) supprimé définitivement, ${removed} fichier(s) R2 effacé(s)`)
  return { ok: true, removedFiles: removed }
})
