import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { RolUsuario } from '../types'

interface Props {
  children: React.ReactNode
  rolesPermitidos?: RolUsuario[]
}

const ProtectedRoute = ({ children, rolesPermitidos }: Props) => {
  const { perfil, cargando } = useAuth()

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  if (!perfil) {
    return <Navigate to="/login" replace />
  }

  if (rolesPermitidos && !rolesPermitidos.includes(perfil.rol)) {
    return <Navigate to="/no-autorizado" replace />
  }

  return <>{children}</>
}

export default ProtectedRoute