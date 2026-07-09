import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

interface Store {
  id: string
  name: string
  description: string
  category: string
  logo_url: string | null
  cover_url: string | null
  theme_settings: {
    primary_color?: string
    secondary_color?: string
    background_color?: string
    text_color?: string
  }
  business_hours: {
    [key: string]: {
      open: string
      close: string
      closed?: boolean
    }
  }
  address_reference: string
  latitude: number
  longitude: number
}

interface Product {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  stock: number
  store_id: string
}

interface ProductDetailProps {
  productId: string
  onBack: () => void
  onAddToCart: (product: any) => void
}

const CATEGORY_LABELS: { [key: string]: string } = {
  ropa: 'Ropa / Confección',
  artesania: 'Artesanía / Alfarería',
  regalos: 'Regalos / Detalles',
  libreria: 'Librería / Papelería',
  plantas: 'Plantas / Vivero',
  estetica: 'Productos Estéticos / Belleza',
  otros: 'Otros Rubros',
}

const DAY_NAMES: { [key: string]: string } = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
}

export function ProductDetail({ productId, onBack, onAddToCart }: ProductDetailProps) {
  const [product, setProduct] = useState<Product | null>(null)
  const [store, setStore] = useState<Store | null>(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    fetchProductAndStore()
  }, [productId])

  const fetchProductAndStore = async () => {
    try {
      setLoading(true)
      
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single()

      if (productError) throw productError
      setProduct(productData)

      if (productData) {
        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('*')
          .eq('id', productData.store_id)
          .single()

        if (storeError) throw storeError
        setStore(storeData)
      }
    } catch (err) {
      console.error('Error fetching product and store:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return `S/. ${price.toFixed(2)}`
  }

  const formatBusinessHours = () => {
    if (!store?.business_hours) return 'No disponible'
    
    const hours = Object.entries(store.business_hours)
      .filter(([_, schedule]) => !schedule.closed)
      .map(([day, schedule]) => `${DAY_NAMES[day]}: ${schedule.open} - ${schedule.close}`)
      .join('\n')
    
    return hours || 'Cerrado'
  }

  const getThemeStyles = () => {
    if (!store?.theme_settings) return {}
    
    return {
      primaryColor: store.theme_settings.primary_color || '#D35400',
      secondaryColor: store.theme_settings.secondary_color || '#2C3E50',
      backgroundColor: store.theme_settings.background_color || '#FAFAFA',
      textColor: store.theme_settings.text_color || '#2C3E50',
    }
  }

  const theme = getThemeStyles()

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div className="skeleton" style={styles.skeleton}></div>
        <p style={styles.loadingText}>Cargando producto...</p>
      </div>
    )
  }

  if (!product || !store) {
    return (
      <div style={styles.errorContainer}>
        <span style={styles.errorIcon}>❌</span>
        <h3 style={styles.errorTitle}>Producto no encontrado</h3>
        <button onClick={onBack} style={styles.backButton}>
          Volver al catálogo
        </button>
      </div>
    )
  }

  const handleAddToCart = () => {
    if (!product || !store) return
    onAddToCart({
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      quantity,
      store_id: store.id,
      store_name: store.name,
    })
  }

  const canAddToCart = quantity > 0 && quantity <= product.stock

  return (
    <div style={{ ...styles.container, backgroundColor: theme.backgroundColor }}>
      {/* Cover Banner */}
      {store.cover_url && (
        <div style={styles.coverContainer}>
          <img
            src={store.cover_url}
            alt={`${store.name} portada`}
            style={styles.coverImage}
          />
        </div>
      )}

      {/* Header */}
      <div style={styles.header}>
        <button onClick={onBack} style={styles.backButton}>
          ← Volver
        </button>
        <div style={styles.storeHeader}>
          {store.logo_url && (
            <img
              src={store.logo_url}
              alt={store.name}
              style={styles.storeLogo}
            />
          )}
          <div>
            <h2 style={{ ...styles.storeName, color: theme.textColor }}>
              {store.name}
            </h2>
            <div style={styles.badgesContainer}>
              <span style={{ ...styles.categoryBadge, backgroundColor: theme.primaryColor }}>
                Rubro: {CATEGORY_LABELS[store.category] || store.category}
              </span>
              {store.category === 'artesania' && (
                <span style={styles.detailBadge}>
                  <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.detailBadgeSvg}>
                    <circle cx="12" cy="8" r="7"></circle>
                    <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                  </svg>
                  Artesanía Auténtica
                </span>
              )}
              {store.category === 'ropa' && (
                <span style={styles.detailBadge}>
                  <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.detailBadgeSvg}>
                    <path d="M20.38 3.46L16 1.64V4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V1.64L3.62 3.46a2 2 0 0 0-1.22 1.84v5.53a2 2 0 0 0 .52 1.34L7 16v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-5l4.08-3.83a2 2 0 0 0 .52-1.34V5.3a2 2 0 0 0-1.22-1.84z"></path>
                  </svg>
                  Confección Local
                </span>
              )}
              <span style={styles.detailBadge}>
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" style={styles.detailBadgeSvg}>
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                Huamanga, Ayacucho
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Content */}
      <div style={styles.content}>
        {/* Product Image */}
        <div style={styles.productImageContainer}>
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
        </div>

        {/* Product Info */}
        <div style={styles.productInfo}>
          <h1 style={{ ...styles.productName, color: theme.textColor }}>
            {product.name}
          </h1>
          <p style={{ ...styles.productDescription, color: theme.textColor }}>
            {product.description}
          </p>
          
          <div style={styles.priceSection}>
            <span style={{ ...styles.price, color: theme.primaryColor }}>
              {formatPrice(product.price)}
            </span>
            <span style={styles.stock}>
              {product.stock} disponibles
            </span>
          </div>

          {/* Quantity Selector */}
          <div style={styles.quantitySection}>
            <label style={{ ...styles.label, color: theme.textColor }}>
              Cantidad:
            </label>
            <div style={styles.quantityControls}>
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                style={styles.quantityButton}
                disabled={quantity <= 1}
              >
                -
              </button>
              <span style={{ ...styles.quantityValue, color: theme.textColor }}>
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                style={styles.quantityButton}
                disabled={quantity >= product.stock}
              >
                +
              </button>
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={!canAddToCart}
            style={{
              ...styles.addToCartButton,
              backgroundColor: theme.primaryColor,
              opacity: canAddToCart ? 1 : 0.5,
              cursor: canAddToCart ? 'pointer' : 'not-allowed',
            }}
          >
            🛒 Agregar al Carrito
          </button>
        </div>

        {/* Store Info */}
        <div style={styles.storeInfo}>
          <h3 style={{ ...styles.sectionTitle, color: theme.textColor }}>
            Información de la Tienda
          </h3>
          <p style={{ ...styles.storeDescription, color: theme.textColor }}>
            {store.description}
          </p>
          
          <div style={styles.infoSection}>
            <h4 style={{ ...styles.infoTitle, color: theme.textColor }}>
              📍 Ubicación de Retiro
            </h4>
            <p style={{ ...styles.infoText, color: theme.textColor }}>
              {store.address_reference}
            </p>
            {store.latitude && store.longitude && (
              <a
                href={`https://maps.google.com/?q=${store.latitude},${store.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...styles.mapLink, color: theme.primaryColor }}
              >
                Ver en Google Maps →
              </a>
            )}
          </div>

          <div style={styles.infoSection}>
            <h4 style={{ ...styles.infoTitle, color: theme.textColor }}>
              🕐 Horarios de Atención
            </h4>
            <pre style={{ ...styles.hoursText, color: theme.textColor }}>
              {formatBusinessHours()}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    fontFamily: 'Inter, sans-serif',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '20px',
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
  errorContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '20px',
    textAlign: 'center' as const,
  },
  errorIcon: {
    fontSize: '64px',
    marginBottom: '16px',
  },
  errorTitle: {
    margin: '0 0 24px 0',
    fontSize: '20px',
    fontWeight: '600',
    color: '#2C3E50',
  },
  backButton: {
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
  coverContainer: {
    width: '100%',
    height: '200px',
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
  },
  header: {
    padding: '20px',
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
  },
  storeHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginTop: '16px',
  },
  storeLogo: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    objectFit: 'cover' as const,
    border: '2px solid #E2E8F0',
  },
  storeName: {
    margin: '0 0 8px 0',
    fontSize: '24px',
    fontWeight: '700',
  },
  categoryBadge: {
    display: 'inline-block',
    color: '#FFFFFF',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
  },
  content: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
  },
  productImageContainer: {
    width: '100%',
    height: '400px',
    backgroundColor: '#F1F5F9',
    borderRadius: '12px',
    overflow: 'hidden',
    marginBottom: '24px',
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
    fontSize: '64px',
    opacity: 0.5,
  },
  productInfo: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '24px',
  },
  productName: {
    margin: '0 0 12px 0',
    fontSize: '28px',
    fontWeight: '700',
  },
  productDescription: {
    margin: '0 0 20px 0',
    fontSize: '16px',
    lineHeight: '1.6',
  },
  priceSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    paddingBottom: '16px',
    borderBottom: '1px solid #E2E8F0',
  },
  price: {
    fontSize: '32px',
    fontWeight: '700',
  },
  stock: {
    fontSize: '14px',
    color: '#27AE60',
    fontWeight: '500',
  },
  quantitySection: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: '600',
  },
  quantityControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  quantityButton: {
    width: '40px',
    height: '40px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    fontSize: '20px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  quantityValue: {
    fontSize: '18px',
    fontWeight: '600',
    minWidth: '40px',
    textAlign: 'center' as const,
  },
  addToCartButton: {
    width: '100%',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '16px',
    fontSize: '16px',
    fontWeight: '600',
    transition: 'opacity 0.2s',
  },
  storeInfo: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '24px',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '20px',
    fontWeight: '600',
  },
  storeDescription: {
    margin: '0 0 24px 0',
    fontSize: '15px',
    lineHeight: '1.6',
  },
  infoSection: {
    marginBottom: '20px',
  },
  infoTitle: {
    margin: '0 0 8px 0',
    fontSize: '16px',
    fontWeight: '600',
  },
  infoText: {
    margin: '0 0 8px 0',
    fontSize: '14px',
    lineHeight: '1.5',
  },
  mapLink: {
    fontSize: '14px',
    fontWeight: '600',
    textDecoration: 'none',
  },
  hoursText: {
    margin: 0,
    fontSize: '13px',
    lineHeight: '1.6',
    fontFamily: 'monospace',
    whiteSpace: 'pre-wrap' as const,
  },
  badgesContainer: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '8px',
    marginTop: '8px',
  },
  detailBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    color: '#334155',
    fontSize: '12px',
    fontWeight: '600',
    padding: '4px 10px',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
  },
  detailBadgeSvg: {
    color: '#D35400',
    marginRight: '4px',
  },
}
