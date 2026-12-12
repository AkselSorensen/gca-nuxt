// Service : produits (réplique des helpers du monolithe Express)
import { enFields } from './productI18n'
import { query } from './db'
import { memo } from '../utils/memo'

export function buildWhereClause(query: Record<string, any> = {}) {
  const clauses: string[] = []
  const values: any[] = []
  let index = 1

  if (query.search) {
    clauses.push(
      `(p.title ILIKE $${index} OR p.short_description ILIKE $${index} OR p.description ILIKE $${index} OR array_to_string(p.tags, ' ') ILIKE $${index})`
    )
    values.push(`%${query.search}%`)
    index += 1
  }
  if (query.category) {
    // Catégorie principale OU catégorie secondaire (product_categories)
    clauses.push(`(c.slug = $${index} OR EXISTS (SELECT 1 FROM product_categories pc JOIN categories c2 ON c2.id = pc.category_id WHERE pc.product_id = p.id AND c2.slug = $${index}))`)
    values.push(String(query.category))
    index += 1
  }
  if (query.tag) {
    clauses.push(`$${index} = ANY(p.tags)`)
    values.push(String(query.tag))
    index += 1
  }
  if (query.discount === 'true') {
    clauses.push(`p.discount_percent > 0`)
  }
  if (query.price_min) {
    clauses.push(`p.price >= $${index}`)
    values.push(Number(query.price_min))
    index += 1
  }
  if (query.price_max) {
    clauses.push(`p.price <= $${index}`)
    values.push(Number(query.price_max))
    index += 1
  }
  if (query.rating) {
    clauses.push(`p.rating >= $${index}`)
    values.push(Number(query.rating))
    index += 1
  }
  clauses.push(`p.is_hidden = FALSE`)

  return {
    sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    values,
  }
}

// Convertit une URL media : data:base64 → /api/media/:id (léger), sinon inchangé.
// Évite d'embarquer des Mo de base64 dans les réponses liste/recherche.
export function mediaUrl(url: any, mediaId: any): string | null {
  if (!url) return null
  const s = String(url)
  if (s.startsWith('data:')) return `/api/media/${mediaId}`
  return s
}

export function mapProduct(row: any) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    ...enFields(row.id),
    description: row.description,
    installation: row.installation,
    price: Number(row.price),
    oldPrice: Number(row.old_price || row.price),
    platform: row.platform || "Garry's Mod",
    videoUrl: row.video_url || null,
    discountPercent: row.discount_percent,
    rating: row.review_count > 0 ? Number(row.rating) : null,
    reviewCount: row.review_count,
    views: row.views,
    isTrending: row.is_trending,
    isFeatured: row.is_featured,
    isNew: row.is_new,
    popularityScore: row.popularity_score,
    sellerId: Number(row.seller_id) || null,
    sellerName: row.seller_name,
    sellerSlug: row.seller_slug,
    sellerAvatar: row.seller_avatar,
    sellerRating: row.seller_rating > 0 ? Number(row.seller_rating) : null,
    sellerReviewCount: Number(row.seller_review_count || 0),
    sellerProductCount: Number(row.seller_product_count || 0),
    category: row.category_name,
    categorySlug: row.category_slug,
    categories: Array.isArray(row.all_categories) ? row.all_categories : [],
    tags: row.tags || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    media: (row.media || []).map((m: any) => ({
      id: m.id,
      type: m.type,
      sortOrder: m.sortOrder,
      thumbnail: mediaUrl(m.thumbnail, m.id),
      url: mediaUrl(m.url, m.id),
    })),
  }
}

// Avis lancés en parallèle de la requête produit (la base est distante : chaque aller-retour coûte ~100 ms)
async function loadProductBySlug(slug: string) {
  const reviewsPromise = query(
    `
      SELECT r.id, r.rating, r.comment, r.created_at, r.user_id, u.display_name, u.avatar_url
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.product_id = (SELECT id FROM products WHERE slug = $1 AND is_hidden = FALSE)
      ORDER BY r.created_at DESC
      LIMIT 100
    `,
    [slug]
  ).catch(() => ({ rows: [] as any[] }))
  const result = await query(
    `
      SELECT
        p.*,
        c.name AS category_name,
        c.slug AS category_slug,
        (SELECT json_agg(json_build_object('name', c3.name, 'slug', c3.slug)) FROM product_categories pc2 JOIN categories c3 ON c3.id = pc2.category_id WHERE pc2.product_id = p.id) AS all_categories,
        s.display_name AS seller_name,
        s.slug AS seller_slug,
        s.avatar_url AS seller_avatar,
        (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r JOIN products p2 ON p2.id = r.product_id WHERE p2.seller_id = s.id) AS seller_rating,
        (SELECT COALESCE(SUM(p2.review_count), 0) FROM products p2 WHERE p2.seller_id = s.id) AS seller_review_count,
        (SELECT COUNT(*) FROM products p2 WHERE p2.seller_id = s.id AND p2.is_hidden = FALSE) AS seller_product_count,
        COALESCE(
          json_agg(
            json_build_object(
              'id', pm.id,
              'type', pm.media_type,
              'url', pm.url,
              'thumbnail', pm.thumbnail_url,
              'sortOrder', pm.sort_order
            )
            ORDER BY pm.sort_order ASC, pm.id ASC
          ) FILTER (WHERE pm.id IS NOT NULL),
          '[]'::json
        ) AS media
      FROM products p
      JOIN categories c ON c.id = p.category_id
      JOIN users s ON s.id = p.seller_id
      LEFT JOIN product_media pm ON pm.product_id = p.id
      WHERE p.slug = $1 AND p.is_hidden = FALSE
      GROUP BY p.id, c.name, c.slug, s.id, s.display_name, s.slug, s.avatar_url
      LIMIT 1
    `,
    [slug]
  )

  if (!result.rowCount) return null
  const product = mapProduct(result.rows[0])

  const reviewsResult = await reviewsPromise

  ;(product as any).reviews = reviewsResult.rows.map((review: any) => ({
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    displayName: review.display_name,
    avatarUrl: review.avatar_url,
    createdAt: review.created_at,
    userId: review.user_id,
  }))

  return product
}

// Partie publique d'un produit, mémorisée 30 s (vidée à chaque modification admin)
// Jamais servi périmé (avis, prix, textes) ; `fresh` : la page vient d'être modifiée (rechargement après un avis), on relit tout de suite
export function getProductPublic(slug: string, fresh = false) {
  if (fresh) return loadProductBySlug(slug)
  return memo('product:' + slug, 30_000, () => loadProductBySlug(slug), 1)
}

// Copie du produit avec l'indicateur « mon avis » propre à l'utilisateur, sans exposer les identifiants
export function productForUser(product: any, userId: number | null) {
  return {
    ...product,
    reviews: (product.reviews || []).map(({ userId: uid, ...r }: any) => ({ ...r, mine: userId ? uid === userId : false })),
  }
}

export async function getProductBySlug(slug: string, userId: number | null = null) {
  const product = await getProductPublic(slug)
  return product ? productForUser(product, userId) : null
}
