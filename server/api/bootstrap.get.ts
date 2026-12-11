// GET /api/bootstrap - données de la home (réplique du monolithe Express)
// Cache navigateur 60s + CDN 5min : données publiques (le champ `user` n'est
// pas utilisé par la home - le header lit /api/me côté client).
import { defineEventHandler, createError, setResponseHeader, getQuery } from 'h3'
import { query } from '../services/db'
import { getSessionLocale } from '../utils/auth'
import { memo } from '../utils/memo'
import { extForMime } from '../utils/landingImages'
import { enFields } from '../services/productI18n'

const DISCORD_INVITE = 'https://discord.gg/KDsEzGRnKs'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=300')
  try {
    const locale = await getSessionLocale(event)

    // Données publiques identiques pour tous les visiteurs : mémorisées 60 s (vidées à chaque modif admin)
    const data = await memo('bootstrap', 60_000, async () => {
    const [categories, trending, discounts, featured, stats] = await Promise.all([
      query(`SELECT c.name, c.slug, c.description,
        (SELECT COUNT(DISTINCT p2.id) FROM products p2
         WHERE p2.is_hidden = FALSE AND (p2.category_id = c.id OR EXISTS (SELECT 1 FROM product_categories pc WHERE pc.category_id = c.id AND pc.product_id = p2.id)))::int AS "productCount"
        FROM categories c ORDER BY c.sort_order ASC, c.name ASC`),
      query(
        `
          SELECT
            p.id,
            p.slug,
            p.title,
            p.short_description,
            p.price,
            p.old_price AS "oldPrice",
            p.discount_percent AS "discountPercent",
            p.rating,
            p.review_count AS "reviewCount",
            p.tags,
            p.is_featured,
            p.is_trending AS "isTrending",
            p.popularity_score AS "popularityScore",
            p.created_at AS "createdAt",
            p.updated_at AS "updatedAt",
            COALESCE(
              (
                SELECT pm.thumbnail_url
                FROM product_media pm
                WHERE pm.product_id = p.id
                ORDER BY pm.sort_order ASC, pm.id ASC
                LIMIT 1
              ),
              ''
            ) AS thumbnail,
            (
              SELECT pm.id
              FROM product_media pm
              WHERE pm.product_id = p.id
              ORDER BY pm.sort_order ASC, pm.id ASC
              LIMIT 1
            ) AS thumbnail_id
          FROM products p
          WHERE p.is_hidden = FALSE AND (p.is_trending = TRUE OR EXISTS (SELECT 1 FROM unnest(p.tags) AS t WHERE LOWER(t) = 'tendance'))
          ORDER BY p.popularity_score DESC, p.views DESC
          LIMIT 48
        `
      ),
      query(
        `
          SELECT
            p.id,
            p.slug,
            p.title,
            p.short_description,
            p.price,
            p.old_price AS "oldPrice",
            p.discount_percent AS "discountPercent",
            p.rating,
            p.review_count AS "reviewCount",
            p.tags,
            p.popularity_score AS "popularityScore",
            p.created_at AS "createdAt",
            p.updated_at AS "updatedAt",
            COALESCE(
              (
                SELECT pm.thumbnail_url
                FROM product_media pm
                WHERE pm.product_id = p.id
                ORDER BY pm.sort_order ASC, pm.id ASC
                LIMIT 1
              ),
              ''
            ) AS thumbnail,
            (
              SELECT pm.id
              FROM product_media pm
              WHERE pm.product_id = p.id
              ORDER BY pm.sort_order ASC, pm.id ASC
              LIMIT 1
            ) AS thumbnail_id
          FROM products p
          WHERE p.is_hidden = FALSE AND p.discount_percent > 0
          ORDER BY p.discount_percent DESC, p.views DESC
          LIMIT 48
        `
      ),
      query(
        `
          SELECT
            c.slug AS category_slug,
            c.name AS category_name,
            json_agg(
              json_build_object(
                'id', p.id,
                'slug', p.slug,
                'title', p.title,
                'shortDescription', p.short_description,
                'price', p.price,
                'oldPrice', p.old_price,
                'discountPercent', p.discount_percent,
                'rating', CASE WHEN p.review_count > 0 THEN p.rating ELSE NULL END,
                'reviewCount', p.review_count,
                'thumbnail', COALESCE(
                  (
                    SELECT pm.thumbnail_url
                    FROM product_media pm
                    WHERE pm.product_id = p.id
                    ORDER BY pm.sort_order ASC, pm.id ASC
                    LIMIT 1
                  ),
                  ''
                ),
                'thumbnailId', (
                  SELECT pm.id
                  FROM product_media pm
                  WHERE pm.product_id = p.id
                  ORDER BY pm.sort_order ASC, pm.id ASC
                  LIMIT 1
                )
              )
              ORDER BY p.popularity_score DESC, p.created_at DESC
            ) AS products
          FROM categories c
          JOIN LATERAL (
            SELECT *
            FROM products p
            WHERE p.category_id = c.id
            ORDER BY p.popularity_score DESC, p.created_at DESC
            LIMIT 5
          ) p ON TRUE
          GROUP BY c.slug, c.name, c.sort_order
          ORDER BY MIN(c.sort_order) ASC
        `
      ),
      query(`
        SELECT
          (SELECT COUNT(*) FROM products WHERE is_hidden = FALSE)::int AS "totalProducts",
          (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status = 'completed')::int AS "totalSales",
          (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r JOIN products pr ON pr.id = r.product_id WHERE pr.is_hidden = FALSE)::float AS "avgRating",
          (SELECT COUNT(*) FROM reviews r2 JOIN products pr2 ON pr2.id = r2.product_id WHERE pr2.is_hidden = FALSE)::int AS "totalReviews",
          (SELECT COUNT(DISTINCT seller_id) FROM products WHERE is_hidden = FALSE)::int AS "totalCreators"
      `),
    ])

    const [landingConfig, sellers] = await Promise.all([
      query('SELECT * FROM admin_landing_config ORDER BY id ASC'),
      query(`SELECT slug, display_name AS username FROM users WHERE role IN ('seller', 'admin') ORDER BY display_name ASC`),
    ])

    // Remplace les thumbnails base64 par des URLs /api/media/:id (léger + cache)
    const thumb = (p0: any) => {
      const p = p0 ? { ...p0, ...enFields(p0.id) } : p0
      if (p && p.thumbnail && String(p.thumbnail).startsWith('data:') && p.thumbnail_id) {
        return { ...p, thumbnail: `/api/media/${p.thumbnail_id}` }
      }
      if (p && p.thumbnailId && p.thumbnail && String(p.thumbnail).startsWith('data:')) {
        return { ...p, thumbnail: `/api/media/${p.thumbnailId}` }
      }
      return p
    }

    return {
      user: null, // jamais d'utilisateur dans le cache CDN - le header lit /api/me
      categories: categories.rows,
      trending: trending.rows.map(thumb),
      discounts: discounts.rows.map(thumb),
      ...(stats.rows[0] || {}),
      featuredByCategory: featured.rows.map((row: any) => ({
        categorySlug: row.category_slug,
        categoryName: row.category_name,
        products: (row.products || []).map(thumb),
      })),
      landingConfig: landingConfig.rows,
      collaborators: ['Tresingo', 'Atelier Nova', 'Hexa Studio', 'Forge 27', 'Northline'],
      sellers: sellers.rows,
      communities: ['Nexus RP', 'Helios City', 'Sector 12', 'NovaLife', 'Blackridge RP'],
      discordInvite: DISCORD_INVITE,
    }
    })
    // Les images de la config d'accueil sont en base64 (180 Ko) : on les remplace par de vraies URLs d'image.
    // L'admin demande ?full=1 pour garder les données brutes (il les renvoie telles quelles à l'enregistrement).
    if (getQuery(event).full === '1') return { ...data, locale }
    const landingConfig = (data.landingConfig || []).map((row: any) => {
      const items = row?.metadata?.items
      if (!Array.isArray(items)) return row
      return {
        ...row,
        metadata: {
          ...row.metadata,
          items: items.map((it: any, i: number) => (
            typeof it?.image === 'string' && it.image.startsWith('data:')
              ? { ...it, image: `/api/landing-image/${encodeURIComponent(row.section_key)}/${i}.${extForMime((it.image.match(/^data:([^;,]+)/) || [])[1] || '')}?v=${it.image.length}` }
              : it
          )),
        },
      }
    })
    return { ...data, landingConfig, locale }
  } catch (error) {
    console.error('Bootstrap error:', error)
    throw createError({ statusCode: 500, statusMessage: 'Unable to load homepage data' })
  }
})
