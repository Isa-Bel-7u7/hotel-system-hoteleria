import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '../services/supabase'
import type { PerfilUsuario } from '../types'

interface AuthContextType {
  perfil: PerfilUsuario | null
  cargando: boolean
  cerrarSesion: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  perfil: null,
  cargando: true,
  cerrarSesion: async () => {},
})

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null)
  const [cargando, setCargando] = useState(true)

  const cargarPerfil = async () => {
    try {
      const { data, error } = await supabase.rpc('rpc_mi_perfil')
      if (error || !data || data.length === 0) {
        setPerfil(null)
      } else {
        setPerfil(data[0] as PerfilUsuario)
      }
    } catch {
      setPerfil(null)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        cargarPerfil()
      } else {
        setCargando(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session) {
          cargarPerfil()
        } else {
          setPerfil(null)
          setCargando(false)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    setPerfil(null)
  }

  return (
    <AuthContext.Provider value={{ perfil, cargando, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)