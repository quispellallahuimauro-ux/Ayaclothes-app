import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

interface Product {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  stock: number
  store_id: string
  stores: {
    id: string
    name: string
    category: string
    logo_url: string | null
  }
}

const CATEGORY_CONFIG = {
  ropa: { icon: '👕', label: 'Ropa' },
  artesania: { icon: '🎨', label: 'Artesanía' },
  regalos: { icon: '🎁', label: 'Regalos' },
  libreria: { icon: '📚', label: 'Librería' },
  plantas: { icon: '🌱', label: 'Plantas' },
  estetica: { icon: '💅', label: 'Estética' },
  otros: { icon: '📦', label: 'Otros' },
}

interface CatalogProps {
  onProductSelect: (product: Product) => void
}

export function Catalog({ onProductSelect }: CatalogProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProducts()
  }, [selectedCategory])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      
      let query = supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          price,
          image_url,
          stock,
          store_id,
          stores (
            id,
            name,
            category,
            logo_url
          )
        `)
        .eq('is_active', true)
        .gt('stock', 0)

      if (selectedCategory) {
        query = query.eq('stores.category', selectedCategory)
      }

      const { data, error } = await query

      if (error) throw error
      
      const formattedProducts = (data || []).map((item: any) => {
        const storeObj = Array.isArray(item.stores) ? item.stores[0] : item.stores;
        return {
          ...item,
          stores: storeObj
        };
      }) as unknown as Product[];
      
      setProducts(formattedProducts)
    } catch (err) {
      console.error('Error fetching products:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return `S/. ${price.toFixed(2)}`
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.headerTitle}>Catálogo de Ayacucho</h2>
        <p style={styles.headerSubtitle}>
          {selectedCategory 
            ? `Mostrando: ${CATEGORY_CONFIG[selectedCategory as keyof typeof CATEGORY_CONFIG]?.label}`
            : 'Todos los productos'}
        </p>
      </div>

      {/* Category Carousel */}
      <div style={styles.carouselContainer}>
        <div style={styles.carousel}>
          <button
            onClick={() => setSelectedCategory(null)}
            style={{
              ...styles.categoryButton,
              ...(selectedCategory === null ? styles.categoryButtonActive : {}),
            }}
          >
            <span style={styles.categoryIcon}>🏠</span>
            <span style={styles.categoryLabel}>Todos</span>
          </button>
          
          {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              style={{
                ...styles.categoryButton,
                ...(selectedCategory === key ? styles.categoryButtonActive : {}),
              }}
            >
              <span style={styles.categoryIcon}>{config.icon}</span>
              <span style={styles.categoryLabel}>{config.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div style={styles.loadingContainer}>
          <div className="skeleton" style={styles.skeleton}></div>
          <p style={styles.loadingText}>Cargando productos...</p>
        </div>
      ) : products.length === 0 ? (
        <div style={styles.emptyState}>
          <span style={styles.emptyIcon}>📭</span>
          <h3 style={styles.emptyTitle}>
            {selectedCategory
              ? `Aún no hay tiendas registradas en el rubro de ${CATEGORY_CONFIG[selectedCategory as keyof typeof CATEGORY_CONFIG]?.label}`
              : 'Aún no hay productos disponibles'}
          </h3>
          <p style={styles.emptyText}>
            {selectedCategory
              ? 'Sé el primero en registrar tu tienda desde el panel de Emprendedor.'
              : 'Vuelve más tarde para ver nuevos productos.'}
          </p>
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              style={styles.clearFilterButton}
            >
              Limpiar Filtros
            </button>
          )}
        </div>
      ) : (
        <div style={styles.productsGrid}>
          {products.map((product) => (
            <div
              key={product.id}
              style={styles.productCard}
              onClick={() => onProductSelect(product)}
            >
              <div style={styles.productImageContainer}>
                <div style={styles.badgeOverlay}>
                  {product.stores.category === 'artesania' && (
                    <span style={styles.badgeItem}>
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.badgeSvg}>
                        <circle cx="12" cy="8" r="7"></circle>
                        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                      </svg>
                      Artesanía Auténtica
                    </span>
                  )}
                  {product.stores.category === 'ropa' && (
                    <span style={styles.badgeItem}>
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.badgeSvg}>
                        <path d="M20.38 3.46L16 1.64V4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V1.64L3.62 3.46a2 2 0 0 0-1.22 1.84v5.53a2 2 0 0 0 .52 1.34L7 16v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-5l4.08-3.83a2 2 0 0 0 .52-1.34V5.3a2 2 0 0 0-1.22-1.84z"></path>
                      </svg>
                      Confección Local
                    </span>
                  )}
                  {product.stores.category !== 'artesania' && product.stores.category !== 'ropa' && (
                    <span style={styles.badgeItem}>
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.badgeSvg}>
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      Huamanga
                    </span>
                  )}
                </div>
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    style={styles.productImage}
                  />
                ) : (
                  <div style={styles.productImagePlaceholder}>
                    <span style={styles.placeholderIcon}>📷</span>
                  </div>
                )}
                <div style={styles.storeBadge}>
                  {product.stores.logo_url ? (
                    <img
                      src={product.stores.logo_url}
                      alt={product.stores.name}
                      style={styles.storeLogo}
                    />
                  ) : (
                    <span style={styles.storeIcon}>🏪</span>
                  )}
                  <span style={styles.storeName}>{product.stores.name}</span>
                </div>
              </div>
              
              <div style={styles.productInfo}>
                <h3 style={styles.productName}>{product.name}</h3>
                <p style={styles.productDescription}>
                  {product.description?.substring(0, 80)}
                  {product.description?.length > 80 ? '...' : ''}
                </p>
                <div style={styles.productFooter}>
                  <span style={styles.productPrice}>{formatPrice(product.price)}</span>
                  <span style={styles.stockBadge}>
                    {product.stock} disponibles
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '100%',
    margin: '0',
    padding: '20px 40px',
    boxSizing: 'border-box' as const,
  },
  header: {
    marginBottom: '24px',
  },
  headerTitle: {
    margin: '0 0 8px 0',
    fontSize: '28px',
    fontWeight: '700',
    color: '#2C3E50',
  },
  headerSubtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#7F8C8D',
  },
  carouselContainer: {
    marginBottom: '32px',
    overflowX: 'auto' as const,
    WebkitOverflowScrolling: 'touch' as const,
  },
  carousel: {
    display: 'flex',
    gap: '12px',
    paddingBottom: '8px',
  },
  categoryButton: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '80px',
    padding: '16px 12px',
    backgroundColor: '#FFFFFF',
    border: '2px solid #E2E8F0',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    flexShrink: 0,
  },
  categoryButtonActive: {
    backgroundColor: '#D35400',
    borderColor: '#D35400',
  },
  categoryIcon: {
    fontSize: '24px',
    marginBottom: '8px',
  },
  categoryLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#475569',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    alignItems: 'center',
    padding: '60px 20px',
  },
  skeleton: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#E2E8F0',
    marginBottom: '16px',
  },
  loadingText: {
    color: '#7F8C8D',
    fontSize: '14px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center' as const,
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '16px',
  },
  emptyTitle: {
    margin: '0 0 12px 0',
    fontSize: '20px',
    fontWeight: '600',
    color: '#2C3E50',
  },
  emptyText: {
    margin: '0 0 24px 0',
    fontSize: '14px',
    color: '#7F8C8D',
    maxWidth: '400px',
  },
  clearFilterButton: {
    backgroundColor: '#2C3E50',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 24px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  productsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '20px',
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    overflow: 'hidden',
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
  },
  productImageContainer: {
    position: 'relative' as const,
    height: '200px',
    backgroundColor: '#F1F5F9',
  },
  productImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
  },
  productImagePlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: '48px',
    opacity: 0.5,
  },
  storeBadge: {
    position: 'absolute' as const,
    bottom: '12px',
    left: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: '6px 12px',
    borderRadius: '20px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  },
  storeLogo: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    objectFit: 'cover' as const,
  },
  storeIcon: {
    fontSize: '16px',
  },
  storeName: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#2C3E50',
  },
  productInfo: {
    padding: '16px',
  },
  productName: {
    margin: '0 0 8px 0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#2C3E50',
  },
  productDescription: {
    margin: '0 0 12px 0',
    fontSize: '13px',
    color: '#7F8C8D',
    lineHeight: '1.4',
  },
  productFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#D35400',
  },
  stockBadge: {
    fontSize: '12px',
    color: '#27AE60',
    fontWeight: '500',
  },
  badgeOverlay: {
    position: 'absolute' as const,
    top: '12px',
    left: '12px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
    zIndex: 2,
  },
  badgeItem: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    backdropFilter: 'blur(4px)',
    color: '#2C3E50',
    fontSize: '11px',
    fontWeight: '700',
    padding: '4px 8px',
    borderRadius: '12px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
    border: '1px solid rgba(255, 255, 255, 0.6)',
  },
  badgeSvg: {
    color: '#D35400',
    marginRight: '4px',
  },
}
