import localforage from 'localforage'
import { supabase } from '../supabaseClient'

// Configure localforage to use IndexedDB
localforage.config({
  name: 'ayaclothes-db',
  storeName: 'offline-orders-queue'
})

export interface OfflineOrderItem {
  product_id: string
  quantity: number
}

export interface OfflineOrder {
  id: string // Temporary UUID on client
  buyer_id: string
  store_id: string
  total_amount: number
  delivery_method: 'retiro' | 'delivery'
  latitude?: number | null
  longitude?: number | null
  delivery_details?: {
    provincia?: string
    distrito?: string
    barrio?: string
    calle?: string
  }
  delivery_reference?: string
  payment_method: 'yape' | 'plin' | 'transferencia' | 'efectivo'
  items: OfflineOrderItem[]
  status: 'pendiente_sincronizacion' | 'sincronizado' | 'conflicto_stock'
  created_at: string
}

export interface OfflineStore {
  id: string
  owner_id: string
  name: string
  description: string
  category: string
  latitude: number
  longitude: number
  address_reference: string
  business_hours: any
  logo_url?: string
  cover_url?: string
  theme_settings: any
  status: 'pendiente_sincronizacion' | 'sincronizado'
  created_at: string
}

const QUEUE_KEY = 'pending_orders'
const STORE_QUEUE_KEY = 'pending_stores'

/**
 * Enqueue a new order locally in IndexedDB.
 */
export const enqueueOrder = async (order: Omit<OfflineOrder, 'status' | 'created_at'>): Promise<OfflineOrder> => {
  const newOrder: OfflineOrder = {
    ...order,
    status: 'pendiente_sincronizacion',
    created_at: new Date().toISOString()
  }

  // Get current queue
  const queue: OfflineOrder[] = (await localforage.getItem<OfflineOrder[]>(QUEUE_KEY)) || []
  queue.push(newOrder)

  // Save updated queue
  await localforage.setItem(QUEUE_KEY, queue)

  // Try to sync immediately if online
  if (navigator.onLine) {
    syncPendingOrders().catch(console.error)
  }

  return newOrder
}

/**
 * Retrieve all orders currently stored in the local queue.
 */
export const getOfflineOrders = async (): Promise<OfflineOrder[]> => {
  return (await localforage.getItem<OfflineOrder[]>(QUEUE_KEY)) || []
}

/**
 * Synchronize all pending orders in the queue to Supabase.
 */
export const syncPendingOrders = async (): Promise<void> => {
  const queue: OfflineOrder[] = (await localforage.getItem<OfflineOrder[]>(QUEUE_KEY)) || []
  const pending = queue.filter(o => o.status === 'pendiente_sincronizacion')

  if (pending.length === 0) return

  console.log(`SyncManager: Sincronizando ${pending.length} pedidos pendientes...`)

  for (const order of pending) {
    try {
      // Call Supabase RPC to handle order and item insertion with stock deduction
      const { data: orderId, error } = await supabase.rpc('create_order_with_items', {
        p_buyer_id: order.buyer_id,
        p_store_id: order.store_id,
        p_total_amount: order.total_amount,
        p_delivery_method: order.delivery_method,
        p_latitude: order.latitude || null,
        p_longitude: order.longitude || null,
        p_delivery_details: order.delivery_details || {},
        p_delivery_reference: order.delivery_reference || '',
        p_payment_method: order.payment_method,
        p_items: order.items
      })

      if (error) throw error

      // If order processed successfully, check state return (RPC sets 'conflicto_stock' status on backend)
      const { data: serverOrder, error: fetchError } = await supabase
        .from('orders')
        .select('status')
        .eq('id', orderId)
        .single()

      if (!fetchError && serverOrder) {
        order.status = serverOrder.status as any
      } else {
        order.status = 'sincronizado'
      }
    } catch (err) {
      console.error(`SyncManager: Error al sincronizar pedido ${order.id}:`, err)
      // Keep in queue to retry later
    }
  }

  // Save back updated queue state
  await localforage.setItem(QUEUE_KEY, queue)
}

/**
 * Enqueue a new store locally in IndexedDB.
 */
export const enqueueStore = async (store: Omit<OfflineStore, 'status' | 'created_at'>): Promise<OfflineStore> => {
  const newStore: OfflineStore = {
    ...store,
    status: 'pendiente_sincronizacion',
    created_at: new Date().toISOString()
  }

  const queue: OfflineStore[] = (await localforage.getItem<OfflineStore[]>(STORE_QUEUE_KEY)) || []
  queue.push(newStore)

  await localforage.setItem(STORE_QUEUE_KEY, queue)

  if (navigator.onLine) {
    syncPendingStores().catch(console.error)
  }

  return newStore
}

/**
 * Synchronize all pending stores in the queue to Supabase.
 */
export const syncPendingStores = async (): Promise<void> => {
  const queue: OfflineStore[] = (await localforage.getItem<OfflineStore[]>(STORE_QUEUE_KEY)) || []
  const pending = queue.filter(s => s.status === 'pendiente_sincronizacion')

  if (pending.length === 0) return

  console.log(`SyncManager: Sincronizando ${pending.length} tiendas pendientes...`)

  for (const store of pending) {
    try {
      const { error } = await supabase.from('stores').upsert({
        owner_id: store.owner_id,
        name: store.name,
        description: store.description,
        category: store.category,
        latitude: store.latitude,
        longitude: store.longitude,
        address_reference: store.address_reference,
        business_hours: store.business_hours,
        logo_url: store.logo_url,
        cover_url: store.cover_url,
        theme_settings: store.theme_settings
      })

      if (error) throw error

      store.status = 'sincronizado'
    } catch (err) {
      console.error(`SyncManager: Error al sincronizar tienda ${store.id}:`, err)
    }
  }

  await localforage.setItem(STORE_QUEUE_KEY, queue)
}

// Auto sync when back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.log('SyncManager: Conexión recuperada. Iniciando autosync...')
    syncPendingOrders().catch(console.error)
    syncPendingStores().catch(console.error)
  })
}
