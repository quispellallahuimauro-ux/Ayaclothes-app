import React, { useState } from 'react'
import { supabase } from '../supabaseClient'

export const Auth: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<'comprador' | 'emprendedor'>('comprador')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      if (isSignUp) {
        // Sign Up with custom metadata that triggers profile creation in Postgres
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone: phone,
              role: role,
            },
          },
        })
        if (error) throw error
        
        if (data.session) {
          setMessage({
            type: 'success',
            text: '¡Registro exitoso! Iniciando sesión...',
          })
        } else {
          setMessage({
            type: 'success',
            text: '¡Registro exitoso! Si desactivaste la confirmación de correo en Supabase, ya puedes iniciar sesión.',
          })
          setIsSignUp(false)
        }
      } else {
        // Sign In
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        setMessage({ type: 'success', text: '¡Sesión iniciada correctamente!' })
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Ocurrió un error inesperado.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>{isSignUp ? 'Crear Cuenta en Ayaclothes' : 'Iniciar Sesión'}</h2>
        <p style={styles.subtitle}>Marketplace Regional de Ayacucho</p>

        {message && (
          <div
            style={{
              ...styles.message,
              backgroundColor: message.type === 'success' ? '#D4EFDF' : '#FADBD8',
              color: message.type === 'success' ? '#196F3D' : '#78281F',
            }}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleAuth} style={styles.form}>
          {isSignUp && (
            <>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Mauro Quispe"
                  style={styles.input}
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>Celular / Teléfono</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 987654321"
                  style={styles.input}
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>Tipo de Usuario</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'comprador' | 'emprendedor')}
                  style={styles.input}
                >
                  <option value="comprador">Comprador Local</option>
                  <option value="emprendedor">Emprendedor / Artesano</option>
                </select>
              </div>
            </>
          )}

          <div style={styles.inputGroup}>
            <label style={styles.label}>Correo Electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ejemplo@ayaclothes.com"
              style={styles.input}
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Procesando...' : isSignUp ? 'Registrarse' : 'Ingresar'}
          </button>
        </form>

        <div style={styles.footer}>
          <button onClick={() => setIsSignUp(!isSignUp)} style={styles.switchButton}>
            {isSignUp ? '¿Ya tienes una cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate aquí'}
          </button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '80vh',
    padding: '20px',
    boxSizing: 'border-box' as const,
  },
  card: {
    backgroundColor: '#FAFAFA',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
    width: '100%',
    maxWidth: '420px',
    padding: '40px 30px',
    boxSizing: 'border-box' as const,
  },
  title: {
    color: '#2C3E50',
    margin: '0 0 5px 0',
    textAlign: 'center' as const,
    fontSize: '22px',
    fontWeight: '600' as const,
  },
  subtitle: {
    color: '#7F8C8D',
    margin: '0 0 25px 0',
    textAlign: 'center' as const,
    fontSize: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '15px',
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
    textAlign: 'left' as const,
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
    width: '100%',
  },
  button: {
    backgroundColor: '#D35400',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontSize: '15px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    marginTop: '10px',
    transition: 'background-color 0.2s',
  },
  message: {
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '15px',
    textAlign: 'center' as const,
  },
  footer: {
    marginTop: '20px',
    display: 'flex',
    justifyContent: 'center',
  },
  switchButton: {
    background: 'none',
    border: 'none',
    color: '#D35400',
    fontSize: '13px',
    cursor: 'pointer',
    textDecoration: 'underline',
    outline: 'none',
  },
}
