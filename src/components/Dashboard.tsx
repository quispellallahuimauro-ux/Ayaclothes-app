import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

interface Product {
  id: string
  name: string
  description: string
  price: number
  stock: number
  image_url?: string
  category?: string
  is_active: boolean
}

interface Order {
  id: string
  total_amount: number
  status: string
  delivery_method: string
  delivery_reference?: string
  payment_method: string
  created_at: string
  buyer_name?: string
  items: OrderItem[]
}

interface OrderItem {
  product_name: string
  quantity: number
  price_at_order: number
}

interface DashboardProps {
  userId: string
  storeId: string
  onEditStore: () => void
  onSignOut: () => void
}

const ORDER_STATUSES = [
  { value: 'pendiente_confirmacion', label: '⏳ Pendiente de Confirmación', color: '#F39C12' },
  { value: 'confirmada', label: '✅ Confirmada', color: '#27AE60' },
  { value: 'entregada', label: '📦 Entregada', color: '#3498DB' },
  { value: 'cancelada', label: '❌ Cancelada', color: '#E74C3C' },
  { value: 'conflicto_stock', label: '⚠️ Conflicto de Stock', color: '#E67E22' }
]

export const Dashboard: React.FC<DashboardProps> = ({ userId, storeId, onEditStore, onSignOut }) => {
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products')
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  
  // Product form state
  const [showProductForm, setShowProductForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productName, setProductName] = useState('')
  const [productDesc, setProductDesc] = useState('')
  const [productPrice, setProductPrice] = useState('')
  const [productStock, setProductStock] = useState('')
  const [productCategory, setProductCategory] = useState('')
  const [savingProduct, setSavingProduct] = useState(false)

  useEffect(() => {
    fetchProducts()
    fetchOrders()
  }, [storeId])

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('store_id', storeId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      console.error('Error fetching products:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          profiles:buyer_id (full_name),
          order_items (
            product_name,
            quantity,
            price_at_order
          )
        `)
        .eq('store_id', storeId)
        .order('created_at', { ascending: false })

      if (error) throw error
      
      const ordersWithBuyer = (data || []).map((order: any) => ({
        ...order,
        buyer_name: order.profiles?.full_name || 'Cliente',
        items: order.order_items || []
      }))
      
      setOrders(ordersWithBuyer)
    } catch (err) {
      console.error('Error fetching orders:', err)
    }
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProduct(true)
    
    try {
      const productData = {
        store_id: storeId,
        name: productName,
        description: productDesc,
        price: parseFloat(productPrice),
        stock: parseInt(productStock),
        category: productCategory || undefined,
        is_active: true
      }

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('products')
          .insert(productData)
        if (error) throw error
      }

      await fetchProducts()
      setShowProductForm(false)
      setEditingProduct(null)
      resetProductForm()
    } catch (err: any) {
      alert(`Error al guardar producto: ${err.message}`)
    } finally {
      setSavingProduct(false)
    }
  }

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product)
    setProductName(product.name)
    setProductDesc(product.description || '')
    setProductPrice(product.price.toString())
    setProductStock(product.stock.toString())
    setProductCategory(product.category || '')
    setShowProductForm(true)
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return
    
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)
      if (error) throw error
      await fetchProducts()
    } catch (err: any) {
      alert(`Error al eliminar producto: ${err.message}`)
    }
  }

  const handleToggleProductActive = async (product: Product) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: !product.is_active })
        .eq('id', product.id)
      if (error) throw error
      await fetchProducts()
    } catch (err: any) {
      alert(`Error al actualizar producto: ${err.message}`)
    }
  }

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId)
      if (error) throw error
      await fetchOrders()
    } catch (err: any) {
      alert(`Error al actualizar pedido: ${err.message}`)
    }
  }

  const resetProductForm = () => {
    setProductName('')
    setProductDesc('')
    setProductPrice('')
    setProductStock('')
    setProductCategory('')
  }

  const handleCancelProductForm = () => {
    setShowProductForm(false)
    setEditingProduct(null)
    resetProductForm()
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Panel de Gestión</h2>
          <p style={styles.subtitle}>Administra tus productos y pedidos</p>
        </div>
        <div style={styles.headerActions}>
          <button onClick={onEditStore} style={styles.secondaryButton}>
            ⚙️ Configurar Tienda
          </button>
          <button onClick={onSignOut} style={styles.signOutButton}>
            Cerrar Sesión
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab('products')}
          style={{ ...styles.tab, ...(activeTab === 'products' ? styles.tabActive : {}) }}
        >
          📦 Mis Productos ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          style={{ ...styles.tab, ...(activeTab === 'orders' ? styles.tabActive : {}) }}
        >
          📋 Pedidos ({orders.length})
        </button>
      </div>

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div style={styles.tabContent}>
          {!showProductForm ? (
            <>
              <button
                onClick={() => setShowProductForm(true)}
                style={styles.addButton}
              >
                + Agregar Producto
              </button>

              {loading ? (
                <p style={styles.loadingText}>Cargando productos...</p>
              ) : products.length === 0 ? (
                <div style={styles.emptyState}>
                  <p style={styles.emptyText}>No tienes productos registrados.</p>
                  <p style={styles.emptySubtext}>Agrega tu primer producto para empezar a vender.</p>
                </div>
              ) : (
                <div style={styles.grid}>
                  {products.map(product => (
                    <div key={product.id} style={{ ...styles.card, opacity: product.is_active ? 1 : 0.6 }}>
                      <div style={styles.cardHeader}>
                        <h3 style={styles.cardTitle}>{product.name}</h3>
                        <span
                          style={{
                            ...styles.statusBadge,
                            backgroundColor: product.is_active ? '#27AE60' : '#95A5A6'
                          }}
                        >
                          {product.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p style={styles.cardDescription}>{product.description || 'Sin descripción'}</p>
                      <div style={styles.cardDetails}>
                        <span style={styles.price}>S/ {product.price.toFixed(2)}</span>
                        <span style={styles.stock}>Stock: {product.stock}</span>
                      </div>
                      {product.category && (
                        <span style={styles.categoryBadge}>{product.category}</span>
                      )}
                      <div style={styles.cardActions}>
                        <button
                          onClick={() => handleEditProduct(product)}
                          style={styles.editButton}
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleToggleProductActive(product)}
                          style={styles.toggleButton}
                        >
                          {product.is_active ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          style={styles.deleteButton}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div style={styles.formContainer}>
              <h3 style={styles.formTitle}>
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
              <form onSubmit={handleSaveProduct} style={styles.form}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Nombre del Producto *</label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Ej. Poncho de Alpaca"
                    style={styles.input}
                  />
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Descripción</label>
                  <textarea
                    value={productDesc}
                    onChange={(e) => setProductDesc(e.target.value)}
                    placeholder="Describe tu producto..."
                    style={{ ...styles.input, height: '80px', resize: 'none' }}
                  />
                </div>

                <div style={styles.row}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Precio (S/) *</label>
                    <input
                      type="number"
                      required
                      step="0.01"
                      min="0"
                      value={productPrice}
                      onChange={(e) => setProductPrice(e.target.value)}
                      placeholder="0.00"
                      style={styles.input}
                    />
                  </div>

                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Stock *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={productStock}
                      onChange={(e) => setProductStock(e.target.value)}
                      placeholder="0"
                      style={styles.input}
                    />
                  </div>
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Categoría (Opcional)</label>
                  <input
                    type="text"
                    value={productCategory}
                    onChange={(e) => setProductCategory(e.target.value)}
                    placeholder="Ej. Textiles, Cerámica, etc."
                    style={styles.input}
                  />
                </div>

                <div style={styles.formActions}>
                  <button
                    type="button"
                    onClick={handleCancelProductForm}
                    style={styles.cancelButton}
                    disabled={savingProduct}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={styles.submitButton}
                    disabled={savingProduct}
                  >
                    {savingProduct ? 'Guardando...' : 'Guardar Producto'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div style={styles.tabContent}>
          {orders.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyText}>No has recibido pedidos aún.</p>
              <p style={styles.emptySubtext}>Los pedidos aparecerán aquí cuando los clientes compren tus productos.</p>
            </div>
          ) : (
            <div style={styles.ordersList}>
              {orders.map(order => {
                const statusConfig = ORDER_STATUSES.find(s => s.value === order.status) || ORDER_STATUSES[0]
                return (
                  <div key={order.id} style={styles.orderCard}>
                    <div style={styles.orderHeader}>
                      <div>
                        <h3 style={styles.orderTitle}>Pedido #{order.id.slice(0, 8)}</h3>
                        <p style={styles.orderDate}>
                          {new Date(order.created_at).toLocaleDateString('es-PE', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <span
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: statusConfig.color
                        }}
                      >
                        {statusConfig.label}
                      </span>
                    </div>

                    <div style={styles.orderInfo}>
                      <p><strong>Cliente:</strong> {order.buyer_name}</p>
                      <p><strong>Método de entrega:</strong> {order.delivery_method === 'retiro' ? '🏪 Retiro en Tienda' : '🚚 Delivery'}</p>
                      {order.delivery_reference && (
                        <p><strong>Referencia:</strong> {order.delivery_reference}</p>
                      )}
                      <p><strong>Método de pago:</strong> {order.payment_method.toUpperCase()}</p>
                    </div>

                    <div style={styles.orderItems}>
                      <strong>Ítems:</strong>
                      {order.items.map((item, idx) => (
                        <div key={idx} style={styles.orderItem}>
                          <span>{item.product_name}</span>
                          <span>x{item.quantity} - S/ {(item.price_at_order * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div style={styles.orderTotal}>
                      <strong>Total: S/ {order.total_amount.toFixed(2)}</strong>
                    </div>

                    <div style={styles.orderActions}>
                      <label style={styles.actionLabel}>Cambiar estado:</label>
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                        style={styles.statusSelect}
                      >
                        {ORDER_STATUSES.map(status => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '900px',
    width: '100%',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
    boxSizing: 'border-box' as const
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '25px',
    paddingBottom: '20px',
    borderBottom: '1px solid #E2E8F0'
  },
  title: {
    color: '#2C3E50',
    margin: '0 0 5px 0',
    fontSize: '24px',
    fontWeight: '600' as const
  },
  subtitle: {
    color: '#7F8C8D',
    margin: 0,
    fontSize: '14px'
  },
  headerActions: {
    display: 'flex',
    gap: '10px'
  },
  secondaryButton: {
    backgroundColor: '#F1F5F9',
    color: '#2C3E50',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    padding: '10px 15px',
    fontSize: '13px',
    fontWeight: '500' as const,
    cursor: 'pointer'
  },
  signOutButton: {
    backgroundColor: '#E74C3C',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 15px',
    fontSize: '13px',
    fontWeight: '500' as const,
    cursor: 'pointer'
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '25px'
  },
  tab: {
    flex: 1,
    padding: '12px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500' as const,
    cursor: 'pointer',
    color: '#64748B'
  },
  tabActive: {
    backgroundColor: '#D35400',
    color: '#FFFFFF',
    borderColor: '#D35400'
  },
  tabContent: {
    minHeight: '300px'
  },
  addButton: {
    backgroundColor: '#27AE60',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginBottom: '20px'
  },
  loadingText: {
    color: '#7F8C8D',
    textAlign: 'center' as const,
    padding: '40px'
  },
  emptyState: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px'
  },
  emptyText: {
    color: '#2C3E50',
    fontSize: '16px',
    fontWeight: '500' as const,
    margin: '0 0 10px 0'
  },
  emptySubtext: {
    color: '#7F8C8D',
    fontSize: '14px',
    margin: 0
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '15px'
  },
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '15px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '10px'
  },
  cardTitle: {
    color: '#2C3E50',
    margin: '0',
    fontSize: '15px',
    fontWeight: '600' as const
  },
  statusBadge: {
    color: '#FFFFFF',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '600' as const
  },
  cardDescription: {
    color: '#64748B',
    fontSize: '13px',
    margin: '0 0 10px 0',
    minHeight: '36px'
  },
  cardDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px'
  },
  price: {
    color: '#D35400',
    fontSize: '16px',
    fontWeight: '600' as const
  },
  stock: {
    color: '#64748B',
    fontSize: '13px'
  },
  categoryBadge: {
    display: 'inline-block',
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    marginBottom: '10px'
  },
  cardActions: {
    display: 'flex',
    gap: '8px',
    borderTop: '1px solid #F1F5F9',
    paddingTop: '10px'
  },
  editButton: {
    flex: 1,
    backgroundColor: '#3498DB',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '8px',
    fontSize: '12px',
    fontWeight: '500' as const,
    cursor: 'pointer'
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#F39C12',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '8px',
    fontSize: '12px',
    fontWeight: '500' as const,
    cursor: 'pointer'
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#E74C3C',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '8px',
    fontSize: '12px',
    fontWeight: '500' as const,
    cursor: 'pointer'
  },
  formContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    padding: '20px'
  },
  formTitle: {
    color: '#2C3E50',
    margin: '0 0 20px 0',
    fontSize: '18px',
    fontWeight: '600' as const
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '15px'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '5px'
  },
  label: {
    color: '#2C3E50',
    fontSize: '13px',
    fontWeight: '500' as const
  },
  input: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box' as const
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '15px'
  },
  formActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '10px'
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    color: '#2C3E50',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer'
  },
  submitButton: {
    flex: 2,
    backgroundColor: '#27AE60',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer'
  },
  ordersList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '15px'
  },
  orderCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '15px'
  },
  orderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '12px',
    paddingBottom: '12px',
    borderBottom: '1px solid #E2E8F0'
  },
  orderTitle: {
    color: '#2C3E50',
    margin: '0 0 5px 0',
    fontSize: '15px',
    fontWeight: '600' as const
  },
  orderDate: {
    color: '#7F8C8D',
    margin: 0,
    fontSize: '12px'
  },
  orderInfo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
    marginBottom: '12px',
    fontSize: '13px',
    color: '#475569'
  },
  orderItems: {
    backgroundColor: '#FFFFFF',
    borderRadius: '6px',
    padding: '10px',
    marginBottom: '12px',
    fontSize: '13px'
  },
  orderItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '4px 0',
    color: '#475569'
  },
  orderTotal: {
    textAlign: 'right' as const,
    fontSize: '16px',
    color: '#D35400',
    fontWeight: '600' as const,
    marginBottom: '12px',
    paddingBottom: '12px',
    borderBottom: '1px solid #E2E8F0'
  },
  orderActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  actionLabel: {
    fontSize: '13px',
    color: '#64748B',
    fontWeight: '500' as const
  },
  statusSelect: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    fontSize: '13px',
    outline: 'none',
    cursor: 'pointer'
  }
}
