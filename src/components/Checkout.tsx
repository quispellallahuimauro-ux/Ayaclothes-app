import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { enqueueOrder } from '../utils/syncManager'

interface CartItem {
  product_id: string
  product_name: string
  price: number
  quantity: number
  store_id: string
  store_name: string
}

interface StoreData {
  id: string
  name: string
  business_hours: any
  latitude: number
  longitude: number
  address_reference: string
}

interface CheckoutProps {
  userId: string
  cartItems: CartItem[]
  onCheckoutComplete: () => void
  onCancel: () => void
}

const PAYMENT_METHODS = [
  { value: 'yape', label: '💚 Yape' },
  { value: 'plin', label: '🟣 Plin' },
  { value: 'transferencia', label: '🏦 Transferencia Bancaria' },
  { value: 'efectivo', label: '💵 Efectivo' }
]

export const Checkout: React.FC<CheckoutProps> = ({ userId, cartItems, onCheckoutComplete, onCancel }) => {
  const [loading, setLoading] = useState(false)
  const [deliveryMethod, setDeliveryMethod] = useState<'retiro' | 'delivery'>('retiro')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [deliveryReference, setDeliveryReference] = useState('')
  
  // Delivery location
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  
  // Store data for validation
  const [storeData, setStoreData] = useState<StoreData | null>(null)
  const [storeHours, setStoreHours] = useState<any>(null)
  const [isOpen, setIsOpen] = useState(true)
  const [nextOpenTime, setNextOpenTime] = useState('')

  useEffect(() => {
    if (cartItems.length > 0) {
      fetchStoreData(cartItems[0].store_id)
    }
  }, [cartItems])

  useEffect(() => {
    if (storeHours) {
      checkStoreHours()
    }
  }, [storeHours])

  const fetchStoreData = async (storeId: string) => {
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('id', storeId)
        .single()

      if (error) throw error
      setStoreData(data)
      setStoreHours(data.business_hours)
    } catch (err) {
      console.error('Error fetching store data:', err)
    }
  }

  const checkStoreHours = () => {
    if (!storeHours) return

    const now = new Date()
    const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
    const currentDay = days[now.getDay()]
    const currentTime = now.getHours() * 60 + now.getMinutes()

    const todayHours = storeHours[currentDay]
    
    if (!todayHours || todayHours.cerrado) {
      setIsOpen(false)
      findNextOpenTime()
      return
    }

    const [openHour, openMin] = todayHours.apertura.split(':').map(Number)
    const [closeHour, closeMin] = todayHours.cierre.split(':').map(Number)
    const openTime = openHour * 60 + openMin
    const closeTime = closeHour * 60 + closeMin

    if (currentTime < openTime || currentTime > closeTime) {
      setIsOpen(false)
      setNextOpenTime(`Abre a las ${todayHours.apertura}`)
    } else {
      setIsOpen(true)
    }
  }

  const findNextOpenTime = () => {
    if (!storeHours) return

    const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
    const now = new Date()
    let currentDayIndex = now.getDay()
    let checkedDays = 0

    while (checkedDays < 7) {
      const nextDayIndex = (currentDayIndex + checkedDays) % 7
      const dayName = days[nextDayIndex]
      const dayHours = storeHours[dayName]

      if (dayHours && !dayHours.cerrado && dayHours.apertura) {
        setNextOpenTime(`${dayName.charAt(0).toUpperCase() + dayName.slice(1)} a las ${dayHours.apertura}`)
        return
      }

      checkedDays++
    }

    setNextOpenTime('La tienda no tiene horarios disponibles')
  }

  const captureDeliveryLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude)
          setLongitude(pos.coords.longitude)
          alert('Ubicación de entrega capturada correctamente.')
        },
        () => {
          alert('No pudimos acceder al GPS. Por favor, ingresa referencias detalladas.')
        }
      )
    } else {
      alert('La geolocalización no está soportada por tu navegador.')
    }
  }

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!paymentMethod) {
      alert('Por favor, selecciona un método de pago.')
      return
    }

    if (deliveryMethod === 'retiro' && !isOpen) {
      alert(`La tienda está cerrada. ${nextOpenTime}`)
      return
    }

    if (deliveryMethod === 'delivery' && (!latitude || !longitude)) {
      alert('Por favor, captura tu ubicación de entrega.')
      return
    }

    if (deliveryMethod === 'delivery' && !deliveryReference) {
      alert('Por favor, ingresa referencias de tu dirección.')
      return
    }

    setLoading(true)
    try {
      const orderData = {
        buyer_id: userId,
        store_id: cartItems[0].store_id,
        total_amount: calculateTotal(),
        delivery_method: deliveryMethod,
        latitude: deliveryMethod === 'delivery' ? latitude : storeData?.latitude,
        longitude: deliveryMethod === 'delivery' ? longitude : storeData?.longitude,
        delivery_details: deliveryMethod === 'delivery' ? {
          provincia: 'Ayacucho',
          distrito: 'Huamanga'
        } : {},
        delivery_reference: deliveryMethod === 'delivery' ? deliveryReference : storeData?.address_reference,
        payment_method: paymentMethod as any,
        items: cartItems.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity
        }))
      }

      // Try to create order directly via RPC
      const { data: orderId, error } = await supabase.rpc('create_order_with_items', {
        p_buyer_id: orderData.buyer_id,
        p_store_id: orderData.store_id,
        p_total_amount: orderData.total_amount,
        p_delivery_method: orderData.delivery_method,
        p_latitude: orderData.latitude,
        p_longitude: orderData.longitude,
        p_delivery_details: orderData.delivery_details,
        p_delivery_reference: orderData.delivery_reference,
        p_payment_method: orderData.payment_method,
        p_items: orderData.items
      })

      if (error) {
        // If offline, enqueue for later sync
        if (!navigator.onLine) {
          await enqueueOrder({
            id: crypto.randomUUID(),
            ...orderData
          })
          alert('Sin conexión. Pedido guardado localmente para sincronización automática.')
        } else {
          throw error
        }
      } else {
        // Check order status for stock conflicts
        const { data: serverOrder } = await supabase
          .from('orders')
          .select('status')
          .eq('id', orderId)
          .single()

        if (serverOrder?.status === 'conflicto_stock') {
          alert('⚠️ Pedido creado con conflicto de stock. Algunos productos no tienen suficiente cantidad. El emprendedor revisará tu pedido.')
        } else {
          alert('¡Pedido confirmado exitosamente!')
        }
      }

      onCheckoutComplete()
    } catch (err: any) {
      alert(`Error al procesar el pedido: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  if (cartItems.length === 0) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>Carrito Vacío</h2>
        <p style={styles.subtitle}>No hay productos en tu carrito.</p>
        <button onClick={onCancel} style={styles.cancelButton}>Volver al Catálogo</button>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Checkout</h2>
      <p style={styles.subtitle}>Revisa tu pedido y confirma la entrega</p>

      <form onSubmit={handleSubmit} style={styles.form}>
        {/* Order Summary */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>Resumen del Pedido</h3>
          <div style={styles.itemsList}>
            {cartItems.map((item, index) => (
              <div key={index} style={styles.itemRow}>
                <div style={styles.itemInfo}>
                  <span style={styles.itemName}>{item.product_name}</span>
                  <span style={styles.itemStore}>Tienda: {item.store_name}</span>
                </div>
                <div style={styles.itemPricing}>
                  <span style={styles.itemQuantity}>x{item.quantity}</span>
                  <span style={styles.itemPrice}>S/ {(item.price * item.quantity).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={styles.totalRow}>
            <strong>Total:</strong>
            <strong style={styles.totalAmount}>S/ {calculateTotal().toFixed(2)}</strong>
          </div>
        </section>

        {/* Delivery Method */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>Método de Entrega</h3>
          <div style={styles.deliveryOptions}>
            <label style={styles.deliveryOption}>
              <input
                type="radio"
                name="delivery"
                value="retiro"
                checked={deliveryMethod === 'retiro'}
                onChange={() => setDeliveryMethod('retiro')}
              />
              <div style={styles.optionContent}>
                <strong>🏪 Retiro en Tienda</strong>
                {storeData && (
                  <span style={styles.optionDetail}>
                    {storeData.address_reference}
                  </span>
                )}
                {!isOpen && deliveryMethod === 'retiro' && (
                  <span style={styles.closedWarning}>
                    ⚠️ Cerrado - {nextOpenTime}
                  </span>
                )}
              </div>
            </label>

            <label style={styles.deliveryOption}>
              <input
                type="radio"
                name="delivery"
                value="delivery"
                checked={deliveryMethod === 'delivery'}
                onChange={() => setDeliveryMethod('delivery')}
              />
              <div style={styles.optionContent}>
                <strong>🚚 Delivery a Domicilio</strong>
                <span style={styles.optionDetail}>
                  Recibe tu pedido en tu ubicación
                </span>
              </div>
            </label>
          </div>
        </section>

        {/* Delivery Details */}
        {deliveryMethod === 'delivery' && (
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>Ubicación de Entrega</h3>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Coordenadas GPS</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={captureDeliveryLocation}
                  style={styles.secondaryButton}
                >
                  📍 Capturar Ubicación
                </button>
                {latitude && longitude && (
                  <span style={styles.coordSpan}>
                    {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </span>
                )}
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Referencias de Dirección (Obligatorio)</label>
              <input
                type="text"
                required
                value={deliveryReference}
                onChange={(e) => setDeliveryReference(e.target.value)}
                placeholder="Ej. A dos cuadras del mercado central, portón azul."
                style={styles.input}
              />
            </div>
          </section>
        )}

        {/* Payment Method */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>Método de Pago</h3>
          <div style={styles.paymentGrid}>
            {PAYMENT_METHODS.map(method => (
              <label key={method.value} style={styles.paymentOption}>
                <input
                  type="radio"
                  name="payment"
                  value={method.value}
                  checked={paymentMethod === method.value}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                {method.label}
              </label>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div style={styles.actions}>
          <button
            type="button"
            onClick={onCancel}
            style={styles.cancelButton}
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || (deliveryMethod === 'retiro' && !isOpen)}
            style={styles.submitButton}
          >
            {loading ? 'Procesando...' : 'Confirmar Pedido'}
          </button>
        </div>
      </form>
    </div>
  )
}

const styles = {
  container: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '600px',
    width: '100%',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
    boxSizing: 'border-box' as const
  },
  title: {
    color: '#2C3E50',
    margin: '0 0 5px 0',
    fontSize: '22px',
    fontWeight: '600' as const
  },
  subtitle: {
    color: '#7F8C8D',
    margin: '0 0 25px 0',
    fontSize: '14px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '25px'
  },
  section: {
    borderBottom: '1px solid #F1F5F9',
    paddingBottom: '20px'
  },
  sectionTitle: {
    margin: '0 0 12px 0',
    color: '#2C3E50',
    fontSize: '16px',
    fontWeight: '600' as const
  },
  itemsList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
    marginBottom: '15px'
  },
  itemRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '10px',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px'
  },
  itemInfo: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px'
  },
  itemName: {
    fontSize: '14px',
    fontWeight: '500' as const,
    color: '#2C3E50'
  },
  itemStore: {
    fontSize: '12px',
    color: '#7F8C8D'
  },
  itemPricing: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'flex-end',
    gap: '4px'
  },
  itemQuantity: {
    fontSize: '12px',
    color: '#7F8C8D'
  },
  itemPrice: {
    fontSize: '14px',
    fontWeight: '600' as const,
    color: '#D35400'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '15px',
    borderTop: '1px solid #E2E8F0',
    fontSize: '16px',
    color: '#2C3E50'
  },
  totalAmount: {
    color: '#D35400',
    fontSize: '18px'
  },
  deliveryOptions: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px'
  },
  deliveryOption: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '12px',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    cursor: 'pointer',
    border: '1px solid #E2E8F0'
  },
  optionContent: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px'
  },
  optionDetail: {
    fontSize: '13px',
    color: '#7F8C8D'
  },
  closedWarning: {
    fontSize: '12px',
    color: '#E67E22',
    fontWeight: '500' as const
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '5px',
    marginTop: '15px'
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
  coordSpan: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '13px',
    color: '#475569',
    fontWeight: '500' as const
  },
  paymentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '10px'
  },
  paymentOption: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    cursor: 'pointer',
    border: '1px solid #E2E8F0',
    fontSize: '13px'
  },
  actions: {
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
    padding: '14px',
    fontSize: '16px',
    fontWeight: '600' as const,
    cursor: 'pointer'
  },
  submitButton: {
    flex: 2,
    backgroundColor: '#D35400',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '14px',
    fontSize: '16px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  }
}
