import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ProtectedRoute from './ProtectedRoute'

// Auth
import Login from '../pages/auth/Login'
import Registro from '../pages/auth/Registro'

// Cliente
import InicioCliente from '../pages/cliente/InicioCliente'

// Personal
import Dashboard from '../pages/personal/Dashboard'
import Reservas from '../pages/personal/Reservas'

// General
import NoAutorizado from '../pages/NoAutorizado'

import Habitaciones from '../pages/personal/Habitaciones'

import Checkin from '../pages/personal/Checkin'

import Checkout from '../pages/personal/Checkout'

import Housekeeping from '../pages/personal/Housekeeping'

import Pagos from '../pages/personal/Pagos'

import Incidencias from '../pages/personal/Incidencias'

import Reportes from '../pages/personal/Reportes'

import Auditoria from '../pages/personal/Auditoria'

const AppRoutes = () => {
  const { perfil, cargando } = useAuth()

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  const rutaInicial = () => {
    if (!perfil) return '/login'
    if (perfil.rol === 'Cliente') return '/cliente/inicio'
    return '/personal/dashboard'
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={rutaInicial()} replace />} />

        {/* Rutas públicas */}
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/no-autorizado" element={<NoAutorizado />} />

        {/* Rutas del cliente */}
        <Route
          path="/cliente/inicio"
          element={
            <ProtectedRoute rolesPermitidos={['Cliente']}>
              <InicioCliente />
            </ProtectedRoute>
          }
        />

        {/* Rutas del personal */}
        <Route
          path="/personal/dashboard"
          element={
            <ProtectedRoute rolesPermitidos={[
              'Administrador', 'Recepcionista',
              'Housekeeping', 'Caja', 'Supervisor'
            ]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/personal/reservas"
          element={
            <ProtectedRoute rolesPermitidos={[
              'Administrador', 'Recepcionista', 'Supervisor'
            ]}>
              <Reservas />
            </ProtectedRoute>
          }
        />
    <Route
  path="/personal/habitaciones"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Recepcionista', 'Supervisor'
    ]}>
      <Habitaciones />
    </ProtectedRoute>
  }
/>
  <Route
  path="/personal/checkin"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Recepcionista', 'Supervisor'
    ]}>
      <Checkin />
    </ProtectedRoute>
  }
/>

<Route
  path="/personal/checkout"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Recepcionista', 'Caja', 'Supervisor'
    ]}>
      <Checkout />
    </ProtectedRoute>
  }
/>
<Route
  path="/personal/housekeeping"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Housekeeping', 'Supervisor'
    ]}>
      <Housekeeping />
    </ProtectedRoute>
  }
/>
<Route
  path="/personal/pagos"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Caja', 'Recepcionista', 'Supervisor'
    ]}>
      <Pagos />
    </ProtectedRoute>
  }
/>
<Route
  path="/personal/incidencias"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Recepcionista', 'Supervisor', 'Housekeeping'
    ]}>
      <Incidencias />
    </ProtectedRoute>
  }
/>
<Route
  path="/personal/reportes"
  element={
    <ProtectedRoute rolesPermitidos={[
      'Administrador', 'Supervisor'
    ]}>
      <Reportes />
    </ProtectedRoute>
  }
/>
<Route
  path="/personal/auditoria"
  element={
    <ProtectedRoute rolesPermitidos={['Administrador', 'Supervisor']}>
      <Auditoria />
    </ProtectedRoute>
  }
/>

        <Route path="*" element={<Navigate to={rutaInicial()} replace />} />
      </Routes>
    </BrowserRouter>
  )
}


export default AppRoutes