import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { Auth } from './components/Auth'
import { StoreProfile } from './components/StoreProfile'
import { Checkout } from './components/Checkout'
import { Dashboard } from './components/Dashboard'
import { Catalog } from './components/Catalog'
import { ProductDetail } from './components/ProductDetail'
import './App.css'

function App() {
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [store, setStore] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showStoreSetup, setShowStoreSetup] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [showDashboard, setShowDashboard] = useState(false)
  const [showProductDetail, setShowProductDetail] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [showAuth, setShowAuth] = useState(false)
  const [editPhone, setEditPhone] = useState('')
  const [editRole, setEditRole] = useState<'comprador' | 'emprendedor'>('comprador')
  const [isEditingProfile, setIsEditingProfile] = useState(false)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        fetchProfile(session.user.id)
        setShowAuth(false)
      } else {
        setLoading(false)
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        if (session) {
          fetchProfile(session.user.id)
          setShowAuth(false)
        } else {
          setProfile(null)
          setStore(null)
          setShowStoreSetup(false)
          setLoading(false)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const fetchProfile = async (userId: string) => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw error
      setProfile(data)
      setEditPhone(data?.phone || '')
      setEditRole(data?.role || 'comprador')

      // If emprendedor, check if store exists
      if (data?.role === 'emprendedor') {
        await fetchStore(userId)
      }
    } catch (err) {
      console.error('Error fetching profile:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) return
    try {
      setLoading(true)
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          full_name: profile?.full_name || session.user.email?.split('@')[0] || 'Nuevo Usuario',
          phone: editPhone,
          role: editRole,
        })

      if (error) throw error
      alert('¡Perfil actualizado con éxito!')
      setIsEditingProfile(false)
      await fetchProfile(session.user.id)
    } catch (err: any) {
      alert('Error al actualizar el perfil: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStore = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', userId)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching store:', error)
      }

      setStore(data || null)
      setShowStoreSetup(!data)
    } catch (err) {
      console.error('Error fetching store:', err)
    }
  }

  const handleStoreSaved = () => {
    setShowStoreSetup(false)
    if (session) {
      fetchStore(session.user.id)
    }
  }

  const handleCheckoutComplete = () => {
    setShowCheckout(false)
    setCartItems([])
  }

  const handleAddToCart = (product: any) => {
    setCartItems([...cartItems, product])
    setShowCheckout(true)
  }

  const handleProductSelect = (product: any) => {
    setSelectedProductId(product.id)
    setShowProductDetail(true)
  }

  const handleBackToCatalog = () => {
    setShowProductDetail(false)
    setSelectedProductId(null)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div className="skeleton" style={styles.skeleton}></div>
        <p style={{ color: '#2C3E50' }}>Cargando sesión...</p>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.logoText}>Ayaclothes</h1>
        {session ? (
          <button onClick={handleSignOut} style={styles.signOutButton}>
            Cerrar Sesión
          </button>
        ) : (
          <button onClick={() => setShowAuth(!showAuth)} style={styles.signOutButton}>
            {showAuth ? 'Ver Catálogo' : 'Iniciar Sesión'}
          </button>
        )}
      </header>

      <main style={styles.main}>
        {!session ? (
          showAuth ? (
            <Auth />
          ) : showProductDetail && selectedProductId ? (
            <ProductDetail
              productId={selectedProductId}
              onBack={handleBackToCatalog}
              onAddToCart={handleAddToCart}
            />
          ) : (
            <Catalog onProductSelect={handleProductSelect} />
          )
        ) : showCheckout ? (
          <Checkout
            userId={session.user.id}
            cartItems={cartItems}
            onCheckoutComplete={handleCheckoutComplete}
            onCancel={() => setShowCheckout(false)}
          />
        ) : showStoreSetup ? (
          <StoreProfile userId={session.user.id} onSaveSuccess={handleStoreSaved} />
        ) : showDashboard ? (
          <Dashboard
            storeId={store?.id}
            onEditStore={() => setShowStoreSetup(true)}
            onSignOut={handleSignOut}
          />
        ) : (
          <div style={styles.profileCard}>
            <h2 style={styles.welcomeTitle}>¡Bienvenido, {profile?.full_name || 'Usuario'}!</h2>
            {isEditingProfile ? (
              <form onSubmit={handleUpdateProfile} style={styles.form}>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Número de Celular</label>
                  <input
                    type="tel"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="Ej. 987654321"
                    style={styles.input}
                  />
                </div>
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Rol en la Aplicación</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as 'comprador' | 'emprendedor')}
                    style={styles.input}
                  >
                    <option value="comprador">Comprador Local</option>
                    <option value="emprendedor">Emprendedor / Artesano</option>
                  </select>
                </div>
                <div style={styles.buttonRow}>
                  <button type="submit" style={styles.saveButton}>
                    Guardar Cambios
                  </button>
                  <button type="button" onClick={() => setIsEditingProfile(false)} style={styles.cancelButton}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div style={styles.infoGroup}>
                  <p><strong>Correo:</strong> {session.user.email}</p>
                  <p><strong>Teléfono:</strong> {profile?.phone || 'No registrado'}</p>
                  <p>
                    <strong>Rol asignado:</strong>{' '}
                    <span
                      style={{
                        ...styles.badge,
                        backgroundColor: profile?.role === 'emprendedor' ? '#D35400' : '#2C3E50',
                      }}
                    >
                      {profile?.role === 'emprendedor' ? 'Emprendedor / Artesano' : 'Comprador Local'}
                    </span>
                  </p>
                  {store && (
                    <p><strong>Tienda:</strong> {store.name} ({store.category})</p>
                  )}
                </div>
                <div style={styles.alert}>
                  <p style={{ margin: 0, fontSize: '13px' }}>
                    Tu sesión ha sido autenticada de forma segura con Supabase Auth. Las políticas RLS
                    en PostgreSQL restringen el acceso a datos según el rol asignado en tu perfil.
                  </p>
                </div>
                <div style={styles.buttonRowHorizontal}>
                  <button onClick={() => setIsEditingProfile(true)} style={styles.configureButton}>
                    ⚙️ Configurar Cuenta
                  </button>
                  {profile?.role === 'emprendedor' && (
                    <>
                      {store ? (
                        <button
                          onClick={() => setShowDashboard(true)}
                          style={styles.editButton}
                        >
                          📊 Ir al Panel de Gestión
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowStoreSetup(true)}
                          style={styles.editButton}
                        >
                          Configurar Tienda
                        </button>
                      )}
                    </>
                  )}
                  {profile?.role === 'comprador' && (
                    <button
                      onClick={() => handleAddToCart({
                        product_id: crypto.randomUUID(),
                        product_name: 'Producto de Prueba',
                        price: 50.00,
                        quantity: 1,
                        store_id: crypto.randomUUID(),
                        store_name: 'Tienda Demo'
                      })}
                      style={styles.demoButton}
                    >
                      🛒 Demo Checkout
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

const styles = {
  container: {
    fontFamily: 'Inter, sans-serif',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column' as const,
    backgroundColor: '#FAFAFA', // Blanco Hueso (DOC-3)
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#FAFAFA',
  },
  skeleton: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#E2E8F0',
    marginBottom: '10px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 30px',
    backgroundColor: '#2C3E50', // Azul Andino Profundo (DOC-3)
    color: '#FFFFFF',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  logoText: {
    margin: 0,
    fontSize: '20px',
    fontWeight: '600' as const,
    letterSpacing: '0.5px',
  },
  signOutButton: {
    backgroundColor: 'transparent',
    border: '1px solid #FFFFFF',
    borderRadius: '6px',
    color: '#FFFFFF',
    padding: '8px 14px',
    fontSize: '13px',
    fontWeight: '500' as const,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  main: {
    flex: 1,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '450px',
    width: '100%',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
  },
  welcomeTitle: {
    margin: '0 0 20px 0',
    color: '#2C3E50',
    fontSize: '22px',
  },
  infoGroup: {
    fontSize: '15px',
    color: '#475569',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '10px',
    marginBottom: '20px',
  },
  badge: {
    color: '#FFFFFF',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600' as const,
  },
  alert: {
    backgroundColor: '#F1F5F9',
    borderLeft: '4px solid #7F8C8D',
    padding: '12px',
    borderRadius: '0 8px 8px 0',
    color: '#475569',
  },
  editButton: {
    backgroundColor: '#D35400',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginTop: '15px',
    transition: 'background-color 0.2s',
  },
  demoButton: {
    backgroundColor: '#27AE60',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginTop: '15px',
    transition: 'background-color 0.2s',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '15px',
    textAlign: 'left' as const,
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '5px',
  },
  label: {
    color: '#2C3E50',
    fontSize: '13px',
    fontWeight: '500' as const,
  },
  input: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    color: '#2C3E50',
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  buttonRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '15px',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#27AE60',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#94A3B8',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
  },
  configureButton: {
    backgroundColor: '#2C3E50',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginTop: '15px',
    transition: 'background-color 0.2s',
  },
  buttonRowHorizontal: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
}

export default App
