import React, { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { enqueueStore } from '../utils/syncManager'

interface StoreProfileProps {
  userId: string
  onSaveSuccess: () => void
}

const CATEGORIES = [
  { value: 'ropa', label: '👕 Tienda de Ropa / Confección' },
  { value: 'artesania', label: '🏺 Artesanía / Alfarería' },
  { value: 'regalos', label: '🎁 Tienda de Regalos' },
  { value: 'libreria', label: '📚 Librería / Papelería' },
  { value: 'plantas', label: '🪴 Tienda de Plantas / Vivero' },
  { value: 'estetica', label: '💄 Productos Estéticos / Belleza' },
  { value: 'otros', label: '🛍️ Otros Rubros' }
]

// Recommended color schemes for accessibility (contrast > 3:1)
const RECOMMENDED_PALETTES = [
  { name: 'Quinua (Tierra y Crema)', bg: '#F9F5EC', text: '#4E3629', btn: '#D35400', btnText: '#FFFFFF' },
  { name: 'Huamanga (Piedra y Carbón)', bg: '#F2F4F4', text: '#1C2833', btn: '#2471A3', btnText: '#FFFFFF' },
  { name: 'Retablo (Blanco y Rojo)', bg: '#FAFAFA', text: '#1B263B', btn: '#E74C3C', btnText: '#FFFFFF' },
  { name: 'Andino Oscuro (Oro y Carbón)', bg: '#1B1B1B', text: '#F1C40F', btn: '#D4AC0D', btnText: '#1B1B1B' }
]

export const StoreProfile: React.FC<StoreProfileProps> = ({ userId, onSaveSuccess }) => {
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [addressRef, setAddressRef] = useState('')

  // Map coordinates (Google Maps / GPS fallback)
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)

  // Image upload state
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>('')
  const [coverPreview, setCoverPreview] = useState<string>('')
  const [uploading, setUploading] = useState(false)

  // Theme settings (Absolute color freedom)
  const [bgColor, setBgColor] = useState('#FAFAFA')
  const [textColor, setTextColor] = useState('#2C3E50')
  const [btnColor, setBtnColor] = useState('#D35400')
  const [contrastWarning, setContrastWarning] = useState(false)

  // Business Hours (JSONB)
  const [hours, setHours] = useState<any>({
    lunes: { apertura: '08:00', cierre: '18:00', cerrado: false },
    martes: { apertura: '08:00', cierre: '18:00', cerrado: false },
    miercoles: { apertura: '08:00', cierre: '18:00', cerrado: false },
    jueves: { apertura: '08:00', cierre: '18:00', cerrado: false },
    viernes: { apertura: '08:00', cierre: '18:00', cerrado: false },
    sabado: { apertura: '09:00', cierre: '14:00', cerrado: false },
    domingo: { apertura: '', cierre: '', cerrado: true }
  })

  // Check color contrast ratio (simple algorithm)
  useEffect(() => {
    // Quick contrast validation: check if bg and text are too close in brightness
    const hexToRgb = (hex: string) => {
      const match = hex.replace('#', '').match(/.{1,2}/g)
      return match ? match.map(x => parseInt(x, 16)) : [255, 255, 255]
    }
    const [r1, g1, b1] = hexToRgb(bgColor)
    const [r2, g2, b2] = hexToRgb(textColor)

    // Calculate relative luminance
    const lum = (r: number, g: number, b: number) => {
      const a = [r, g, b].map(v => {
        v /= 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722
    }
    const l1 = lum(r1, g1, b1)
    const l2 = lum(r2, g2, b2)
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)

    // Alert if contrast ratio is lower than 3:1 (minimum recommended)
    setContrastWarning(ratio < 3.0)
  }, [bgColor, textColor])

  const applyPalette = (palette: typeof RECOMMENDED_PALETTES[0]) => {
    setBgColor(palette.bg)
    setTextColor(palette.text)
    setBtnColor(palette.btn)
  }

  const handleHourChange = (day: string, field: 'apertura' | 'cierre' | 'cerrado', value: any) => {
    setHours((prev: any) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }))
  }

  const captureGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude)
          setLongitude(pos.coords.longitude)
          alert('Ubicación capturada correctamente desde el GPS local.')
        },
        () => {
          alert('No pudimos acceder al sensor GPS. Por favor, escribe referencias detalladas de tu dirección.')
        }
      )
    } else {
      alert('La geolocalización no está soportada por tu navegador.')
    }
  }

  const compressToWebP = async (file: File, maxWidth: number = 800): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const scale = Math.min(1, maxWidth / img.width)
          canvas.width = img.width * scale
          canvas.height = img.height * scale
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            canvas.toBlob((blob) => {
              if (blob) resolve(blob)
              else reject(new Error('Error al comprimir imagen'))
            }, 'image/webp', 0.8)
          } else {
            reject(new Error('Error al obtener contexto de canvas'))
          }
        }
        img.onerror = () => reject(new Error('Error al cargar imagen'))
        img.src = e.target?.result as string
      }
      reader.onerror = () => reject(new Error('Error al leer archivo'))
      reader.readAsDataURL(file)
    })
  }

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      try {
        const compressed = await compressToWebP(file, 300)
        setLogoFile(compressed as File)
        setLogoPreview(URL.createObjectURL(compressed))
      } catch (err) {
        alert('Error al procesar la imagen del logotipo')
      }
    }
  }

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      try {
        const compressed = await compressToWebP(file, 1200)
        setCoverFile(compressed as File)
        setCoverPreview(URL.createObjectURL(compressed))
      } catch (err) {
        alert('Error al procesar la imagen de portada')
      }
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!category) {
      alert('Por favor, selecciona la categoría de tu emprendimiento.')
      return
    }

    setLoading(true)
    setUploading(true)
    try {
      let logoUrl = ''
      let coverUrl = ''

      // Upload logo if provided
      if (logoFile) {
        const fileName = `logos/${userId}_${Date.now()}.webp`
        const { error: logoError } = await supabase.storage
          .from('store-images')
          .upload(fileName, logoFile, { contentType: 'image/webp' })
        if (logoError) throw logoError
        const { data: logoData } = supabase.storage
          .from('store-images')
          .getPublicUrl(fileName)
        logoUrl = logoData.publicUrl
      }

      // Upload cover if provided
      if (coverFile) {
        const fileName = `covers/${userId}_${Date.now()}.webp`
        const { error: coverError } = await supabase.storage
          .from('store-images')
          .upload(fileName, coverFile, { contentType: 'image/webp' })
        if (coverError) throw coverError
        const { data: coverData } = supabase.storage
          .from('store-images')
          .getPublicUrl(fileName)
        coverUrl = coverData.publicUrl
      }

      const themeSettings = {
        background_color: bgColor,
        text_color: textColor,
        button_color: btnColor,
        button_text_color: '#FFFFFF'
      }

      const storeData = {
        owner_id: userId,
        name,
        description,
        category,
        latitude: latitude || 0,
        longitude: longitude || 0,
        address_reference: addressRef,
        business_hours: hours,
        logo_url: logoUrl || undefined,
        cover_url: coverUrl || undefined,
        theme_settings: themeSettings
      }

      // Try to save directly to Supabase first
      const { error } = await supabase.from('stores').upsert(storeData)

      if (error) {
        // If offline, enqueue for later sync
        if (!navigator.onLine) {
          await enqueueStore({
            id: crypto.randomUUID(),
            ...storeData,
            logo_url: logoUrl || undefined,
            cover_url: coverUrl || undefined
          })
          alert('Sin conexión. Datos guardados localmente para sincronización automática.')
        } else {
          throw error
        }
      } else {
        alert('¡Configuración de tienda guardada exitosamente!')
      }

      onSaveSuccess()
    } catch (err: any) {
      alert(`Error al guardar: ${err.message}`)
    } finally {
      setLoading(false)
      setUploading(false)
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Configura tu Perfil de Marca y Tienda</h2>
      <p style={styles.subtitle}>Configura tus ubicaciones, horarios de atención y tu estilo visual</p>

      <form onSubmit={handleSave} style={styles.form}>
        {/* Basic Shop Data */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>1. Datos Comerciales</h3>
          <div style={styles.grid}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Nombre Comercial de la Tienda</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Confecciones Quinua"
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Categoría / Rubro del Emprendimiento</label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={styles.input}
              >
                <option value="">-- Selecciona una categoría --</option>
                {CATEGORIES.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ ...styles.inputGroup, marginTop: '15px' }}>
            <label style={styles.label}>Descripción de Especialidades</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Especialistas en ponchos bordados y chompas de alpaca."
              style={{ ...styles.input, height: '70px', resize: 'none' }}
            />
          </div>

          {/* Image Upload Section */}
          <div style={{ marginTop: '20px' }}>
            <div style={styles.grid}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Logotipo de la Tienda (Opcional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  style={styles.input}
                />
                {logoPreview && (
                  <img
                    src={logoPreview}
                    alt="Logo preview"
                    style={{ width: '60px', height: '60px', objectFit: 'contain', marginTop: '10px', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                  />
                )}
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>Portada de la Tienda (Opcional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  style={styles.input}
                />
                {coverPreview && (
                  <img
                    src={coverPreview}
                    alt="Cover preview"
                    style={{ width: '100%', height: '80px', objectFit: 'cover', marginTop: '10px', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Location & GPS */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>2. Ubicación Física para Retiro de Productos</h3>
          <p style={styles.desc}>
            Permite a tus clientes saber exactamente dónde recoger sus compras. Posiciona tu tienda en el mapa o captura tu GPS.
          </p>

          <div style={styles.grid}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Dirección y Referencias Exactas (Obligatorio)</label>
              <input
                type="text"
                required
                value={addressRef}
                onChange={(e) => setAddressRef(e.target.value)}
                placeholder="Ej. A media cuadra de la Plaza de Quinua, portón marrón."
                style={styles.input}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Coordenadas Geográficas (Google Maps / GPS)</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" onClick={captureGPS} style={styles.secondaryButton}>
                  📍 Capturar GPS Actual
                </button>
                {latitude && longitude && (
                  <span style={styles.coordSpan}>
                    {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={styles.mapPlaceholder}>
            <div style={styles.mapText}>
              🗺️ [Módulo de Ubicación GPS]<br />
              <span style={{ fontSize: '11px', color: '#7F8C8D' }}>
                Las coordenadas se usarán para el guiado de entrega en Ayacucho.
              </span>
            </div>
          </div>
        </section>

        {/* Business Hours */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>3. Horario de Atención Semanal</h3>
          <div style={styles.hoursGrid}>
            {Object.keys(hours).map(day => (
              <div key={day} style={styles.hourRow}>
                <span style={styles.dayLabel}>{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={hours[day].cerrado}
                    onChange={(e) => handleHourChange(day, 'cerrado', e.target.checked)}
                  />
                  Cerrado
                </label>
                {!hours[day].cerrado && (
                  <>
                    <input
                      type="time"
                      value={hours[day].apertura}
                      onChange={(e) => handleHourChange(day, 'apertura', e.target.value)}
                      style={styles.timeInput}
                    />
                    <span style={{ fontSize: '13px' }}>a</span>
                    <input
                      type="time"
                      value={hours[day].cierre}
                      onChange={(e) => handleHourChange(day, 'cierre', e.target.value)}
                      style={styles.timeInput}
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Dynamic Color Palette Customizer */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>4. Estilo de Marca (Libertad Absoluta de Colores)</h3>
          <p style={styles.desc}>
            Personaliza el fondo, texto y botones de tu tienda. Te mostramos recomendaciones andinas de alto contraste para mejorar las ventas.
          </p>

          <div style={styles.grid}>
            <div style={styles.colorSelectors}>
              <div style={styles.colorRow}>
                <label style={styles.label}>Fondo de la Tienda</label>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} style={styles.colorPicker} />
              </div>
              <div style={styles.colorRow}>
                <label style={styles.label}>Color del Texto</label>
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} style={styles.colorPicker} />
              </div>
              <div style={styles.colorRow}>
                <label style={styles.label}>Botones Principales</label>
                <input type="color" value={btnColor} onChange={(e) => setBtnColor(e.target.value)} style={styles.colorPicker} />
              </div>
            </div>

            <div>
              <label style={styles.label}>Sugerencias de combinación de colores:</label>
              <div style={styles.paletteGrid}>
                {RECOMMENDED_PALETTES.map(pal => (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() => applyPalette(pal)}
                    style={styles.paletteCard}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 600 }}>{pal.name}</span>
                    <div style={{ display: 'flex', gap: '3px', marginTop: '5px' }}>
                      <span style={{ ...styles.dot, backgroundColor: pal.bg }} />
                      <span style={{ ...styles.dot, backgroundColor: pal.text }} />
                      <span style={{ ...styles.dot, backgroundColor: pal.btn }} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Contrast Warning alert */}
          {contrastWarning && (
            <div style={styles.warningAlert}>
              ⚠️ <strong>Advertencia de Lectura:</strong> La combinación elegida tiene poco contraste.
              Algunos clientes podrían tener dificultades para ver tus productos bajo la luz del sol en Ayacucho.
            </div>
          )}

          {/* Live Preview card */}
          <div style={{ ...styles.previewBox, backgroundColor: bgColor, color: textColor }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', opacity: 0.7 }}>Previsualización en tiempo real de tu tienda</span>
            <h4 style={{ margin: '5px 0', color: textColor }}>{name || 'Mi Marca Artesanal'}</h4>
            <p style={{ margin: '5px 0 10px 0', fontSize: '13px', color: textColor }}>
              {description || 'Aquí se verá la descripción de tus especialidades textiles o cerámicas.'}
            </p>
            <button type="button" style={{ ...styles.previewBtn, backgroundColor: btnColor }}>
              Añadir al Carrito
            </button>
          </div>
        </section>

        <button type="submit" disabled={loading || uploading} style={styles.saveButton}>
          {loading || uploading ? 'Guardando...' : 'Guardar Perfil y Estilos'}
        </button>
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
    maxWidth: '750px',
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
    margin: '0 0 30px 0',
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
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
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
  mapPlaceholder: {
    marginTop: '15px',
    backgroundColor: '#F8FAFC',
    border: '1px dashed #CBD5E1',
    borderRadius: '8px',
    height: '100px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center' as const
  },
  mapText: {
    fontSize: '13px',
    color: '#2C3E50',
    fontWeight: '500' as const
  },
  mapError: {
    fontSize: '13px',
    color: '#E67E22',
    fontWeight: '500' as const
  },
  desc: {
    color: '#7F8C8D',
    fontSize: '13px',
    margin: '0 0 15px 0'
  },
  hoursGrid: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '10px'
  },
  hourRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  dayLabel: {
    width: '90px',
    fontSize: '13px',
    fontWeight: '500' as const,
    color: '#475569'
  },
  timeInput: {
    padding: '5px',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    fontSize: '13px'
  },
  colorSelectors: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px'
  },
  colorRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px'
  },
  colorPicker: {
    border: 'none',
    width: '45px',
    height: '35px',
    cursor: 'pointer',
    borderRadius: '4px',
    backgroundColor: 'transparent'
  },
  paletteGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
    marginTop: '5px'
  },
  paletteCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '8px',
    cursor: 'pointer',
    textAlign: 'left' as const,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'flex-start'
  },
  dot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    display: 'inline-block',
    border: '1px solid #CBD5E1'
  },
  warningAlert: {
    backgroundColor: '#FEF9E7',
    borderLeft: '4px solid #F1C40F',
    color: '#7D6608',
    padding: '10px 15px',
    borderRadius: '0 8px 8px 0',
    fontSize: '13px',
    marginTop: '15px'
  },
  previewBox: {
    marginTop: '20px',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '15px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'flex-start'
  },
  previewBtn: {
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 15px',
    fontSize: '12px',
    fontWeight: '600' as const,
    cursor: 'default'
  },
  saveButton: {
    backgroundColor: '#D35400',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '14px',
    fontSize: '16px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginTop: '15px',
    transition: 'background-color 0.2s'
  }
}
