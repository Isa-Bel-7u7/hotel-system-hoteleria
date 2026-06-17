import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getReservas, confirmarReserva, cancelarReserva, getClientes, getHabitacionesDisponibles } from '../../services/api'
import { supabase } from '../../services/supabase'

const estadoConfig: Record<string, { bg: string; text: string; label: string }> = {
  pendiente:   { bg: 'rgba(212,175,106,0.12)', text: '#d4af6a', label: 'Pendiente'  },
  confirmada:  { bg: 'rgba(82,201,122,0.12)',  text: '#52c97a', label: 'Confirmada' },
  en_estadia:  { bg: 'rgba(106,184,212,0.12)', text: '#6ab8d4', label: 'En estadía' },
  finalizada:  { bg: 'rgba(160,160,180,0.12)', text: '#a0a0b4', label: 'Finalizada' },
  cancelada:   { bg: 'rgba(212,100,100,0.12)', text: '#d46464', label: 'Cancelada'  },
  no_show:     { bg: 'rgba(180,100,180,0.12)', text: '#b464b4', label: 'No show'    },
}

type Reserva = {
  reserva_id: string
  codigo_reserva: string
  cliente_nombre: string
  cliente_correo: string
  fecha_entrada: string
  fecha_salida: string
  estado: string
  origen: string
  total_estimado: number
  cantidad_habitaciones: number
}

const inputStyle = {
  width: '100%',
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(212,175,106,0.2)',
  borderRadius: 8,
  padding: '11px 14px',
  fontFamily: 'Montserrat, sans-serif',
  fontSize: '0.82rem',
  fontWeight: 300,
  color: '#f0ece4',
  outline: 'none',
} as React.CSSProperties

const labelStyle = {
  fontSize: '0.62rem',
  fontWeight: 600,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'rgba(240,236,228,0.35)',
  display: 'block',
  marginBottom: 7,
} as React.CSSProperties

const Reservas = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)

  // Datos
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [reservaSeleccionada, setReservaSeleccionada] = useState<Reserva | null>(null)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Modal nueva reserva
  const [modalNueva, setModalNueva] = useState(false)
  const [clientes, setClientes] = useState<any[]>([])
  const [habitacionesDisp, setHabitacionesDisp] = useState<any[]>([])
  const [formClienteId, setFormClienteId] = useState('')
  const [formHabitacionId, setFormHabitacionId] = useState('')
  const [formFechaEntrada, setFormFechaEntrada] = useState('')
  const [formFechaSalida, setFormFechaSalida] = useState('')
  const [formAdultos, setFormAdultos] = useState(1)
  const [formNinos, setFormNinos] = useState(0)
  const [formObservaciones, setFormObservaciones] = useState('')
  const [buscandoHabs, setBuscandoHabs] = useState(false)
  const [procesandoNueva, setProcesandoNueva] = useState(false)
  const [exitoNueva, setExitoNueva] = useState(false)
  const [errorNueva, setErrorNueva] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarReservas()
    return () => clearTimeout(t)
  }, [])

  const cargarReservas = async () => {
    try {
      setCargando(true)
      const data = await getReservas()
      setReservas(data as Reserva[])
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las reservas.')
    } finally {
      setCargando(false)
    }
  }

  const handleConfirmar = async (id: string) => {
    try {
      setProcesando(true)
      await confirmarReserva(id)
      await cargarReservas()
      setReservaSeleccionada(null)
    } catch (err) {
      console.error(err)
    } finally {
      setProcesando(false)
    }
  }

  const handleCancelar = async (id: string) => {
    try {
      setProcesando(true)
      await cancelarReserva(id, 'Cancelada por personal del hotel')
      await cargarReservas()
      setReservaSeleccionada(null)
    } catch (err) {
      console.error(err)
    } finally {
      setProcesando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  // ── Modal nueva reserva ──────────────────────────
  const abrirModalNueva = async () => {
    setModalNueva(true)
    setExitoNueva(false)
    setErrorNueva(null)
    setFormClienteId('')
    setFormHabitacionId('')
    setFormFechaEntrada('')
    setFormFechaSalida('')
    setFormAdultos(1)
    setFormNinos(0)
    setFormObservaciones('')
    setHabitacionesDisp([])
    try {
      const clientesData = await getClientes()
      setClientes(clientesData)
    } catch (err) {
      console.error(err)
    }
  }

  const buscarHabitacionesDisp = async () => {
    if (!formFechaEntrada || !formFechaSalida) return
    try {
      setBuscandoHabs(true)
      const data = await getHabitacionesDisponibles(formFechaEntrada, formFechaSalida)
      setHabitacionesDisp(data)
    } catch (err) {
      console.error(err)
    } finally {
      setBuscandoHabs(false)
    }
  }

  const handleCrearReserva = async () => {
    if (!formClienteId || !formHabitacionId || !formFechaEntrada || !formFechaSalida) return
    setProcesandoNueva(true)
    setErrorNueva(null)
    try {
      const { error: rpcError } = await supabase.rpc('rpc_crear_reserva_cliente', {
        p_cliente_id: formClienteId,
        p_habitacion_id: formHabitacionId,
        p_fecha_entrada: formFechaEntrada,
        p_fecha_salida: formFechaSalida,
        p_cantidad_adultos: formAdultos,
        p_cantidad_ninos: formNinos,
        p_origen: 'recepcion',
        p_observaciones: formObservaciones || null,
      })
      if (rpcError) throw rpcError
      setExitoNueva(true)
      await cargarReservas()
      setTimeout(() => {
        setExitoNueva(false)
        setModalNueva(false)
      }, 2000)
    } catch (err: any) {
      setErrorNueva(err?.message ?? 'Error al crear la reserva.')
    } finally {
      setProcesandoNueva(false)
    }
  }

  const reservasFiltradas = reservas.filter((r) => {
    const matchBusqueda =
      r.codigo_reserva?.toLowerCase().includes(busqueda.toLowerCase()) ||
      r.cliente_nombre?.toLowerCase().includes(busqueda.toLowerCase())
    const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado
    return matchBusqueda && matchEstado
  })

  const menuItems = [
    { icono: '⊞', label: 'Dashboard',    ruta: '/personal/dashboard'    },
    { icono: '📅', label: 'Reservas',     ruta: '/personal/reservas'     },
    { icono: '🛏',  label: 'Habitaciones', ruta: '/personal/habitaciones' },
    { icono: '✓',  label: 'Check-in',     ruta: '/personal/checkin'      },
    { icono: '↗',  label: 'Check-out',    ruta: '/personal/checkout'     },
    { icono: '🧹', label: 'Housekeeping', ruta: '/personal/housekeeping' },
    { icono: '💳', label: 'Pagos',        ruta: '/personal/pagos'        },
    { icono: '⚠',  label: 'Incidencias',  ruta: '/personal/incidencias'  },
    { icono: '📊', label: 'Reportes',     ruta: '/personal/reportes'     },
    { icono: '📋', label: 'Auditoría',    ruta: '/personal/auditoria'    },
  ]

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300&family=Montserrat:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .page-root { display: flex; min-height: 100vh; background: #0c0c0e; font-family: 'Montserrat', sans-serif; color: #f0ece4; }
        .sidebar { width: ${sidebarAbierto ? '240px' : '68px'}; background: #0f0f12; border-right: 1px solid rgba(212,175,106,0.1); display: flex; flex-direction: column; transition: width 0.35s cubic-bezier(0.16,1,0.3,1); overflow: hidden; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; }
        .sidebar-header { padding: 28px 18px 24px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: center; gap: 12px; min-height: 80px; }
        .sidebar-logo-icon { width: 32px; height: 32px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-family: 'Cormorant Garamond', serif; font-size: 1.1rem; color: #0a0a0a; font-weight: 600; flex-shrink: 0; }
        .sidebar-logo-text { font-family: 'Cormorant Garamond', serif; font-size: 1.15rem; font-weight: 400; color: #d4af6a; letter-spacing: 0.1em; white-space: nowrap; opacity: ${sidebarAbierto ? '1' : '0'}; transition: opacity 0.2s; }
        .sidebar-nav { flex: 1; padding: 16px 10px; overflow-y: auto; overflow-x: hidden; }
        .sidebar-nav::-webkit-scrollbar { width: 3px; }
        .sidebar-nav::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); border-radius: 2px; }
        .nav-section-label { font-size: 0.58rem; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: rgba(240,236,228,0.25); padding: 8px 8px 6px; white-space: nowrap; opacity: ${sidebarAbierto ? '1' : '0'}; transition: opacity 0.2s; }
        .nav-item { display: flex; align-items: center; gap: 12px; padding: 10px 8px; border-radius: 8px; cursor: pointer; transition: background 0.2s; margin-bottom: 2px; white-space: nowrap; overflow: hidden; position: relative; }
        .nav-item:hover { background: rgba(212,175,106,0.08); }
        .nav-item.activo { background: rgba(212,175,106,0.12); }
        .nav-item.activo::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 3px; height: 20px; background: #d4af6a; border-radius: 0 2px 2px 0; }
        .nav-icon { font-size: 1rem; width: 20px; text-align: center; flex-shrink: 0; }
        .nav-label { font-size: 0.78rem; font-weight: 400; color: rgba(240,236,228,0.6); opacity: ${sidebarAbierto ? '1' : '0'}; transition: opacity 0.2s, color 0.2s; }
        .nav-item.activo .nav-label { color: #d4af6a; }
        .nav-item:hover .nav-label { color: #f0ece4; }
        .sidebar-footer { padding: 16px 10px; border-top: 1px solid rgba(212,175,106,0.08); }
        .user-card { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 8px; cursor: pointer; transition: background 0.2s; overflow: hidden; }
        .user-card:hover { background: rgba(212,175,106,0.06); }
        .user-avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #1a1a2e, #2a2a4e); border: 1px solid rgba(212,175,106,0.3); display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 600; color: #d4af6a; flex-shrink: 0; }
        .user-info { overflow: hidden; opacity: ${sidebarAbierto ? '1' : '0'}; transition: opacity 0.2s; }
        .user-name { font-size: 0.75rem; font-weight: 500; color: #f0ece4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .user-role { font-size: 0.65rem; color: #d4af6a; letter-spacing: 0.06em; }
        .btn-logout { display: flex; align-items: center; gap: 10px; padding: 8px; width: 100%; background: none; border: none; cursor: pointer; border-radius: 8px; margin-top: 6px; transition: background 0.2s; overflow: hidden; }
        .btn-logout:hover { background: rgba(220,60,60,0.08); }
        .btn-logout-icon { font-size: 0.9rem; width: 20px; text-align: center; flex-shrink: 0; color: rgba(240,100,100,0.7); }
        .btn-logout-text { font-size: 0.75rem; color: rgba(240,100,100,0.7); white-space: nowrap; opacity: ${sidebarAbierto ? '1' : '0'}; transition: opacity 0.2s; }
        .main { flex: 1; margin-left: ${sidebarAbierto ? '240px' : '68px'}; transition: margin-left 0.35s cubic-bezier(0.16,1,0.3,1); display: flex; flex-direction: column; min-height: 100vh; }
        .topbar { height: 64px; background: rgba(15,15,18,0.8); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: center; padding: 0 28px; gap: 16px; position: sticky; top: 0; z-index: 50; }
        .toggle-btn { width: 36px; height: 36px; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; flex-shrink: 0; }
        .toggle-btn:hover { background: rgba(212,175,106,0.1); }
        .toggle-icon { display: flex; flex-direction: column; gap: 4px; }
        .toggle-icon span { display: block; height: 1.5px; background: rgba(240,236,228,0.6); border-radius: 2px; }
        .toggle-icon span:nth-child(1) { width: 16px; }
        .toggle-icon span:nth-child(2) { width: 12px; }
        .toggle-icon span:nth-child(3) { width: 16px; }
        .topbar-title { flex: 1; }
        .topbar-title h2 { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 400; color: #f0ece4; line-height: 1; }
        .topbar-title p { font-size: 0.68rem; color: rgba(240,236,228,0.35); letter-spacing: 0.06em; margin-top: 2px; }
        .content { padding: 28px; flex: 1; opacity: ${visible ? '1' : '0'}; transform: translateY(${visible ? '0' : '16px'}); transition: all 0.7s cubic-bezier(0.16,1,0.3,1) 0.2s; }
        .toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
        .search-box { flex: 1; min-width: 220px; position: relative; }
        .search-box input { width: 100%; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 16px 10px 38px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); font-size: 0.85rem; }
        .filter-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
        .filter-tab { padding: 8px 14px; border-radius: 8px; font-size: 0.7rem; font-weight: 500; letter-spacing: 0.06em; cursor: pointer; border: 1px solid rgba(212,175,106,0.15); background: transparent; color: rgba(240,236,228,0.45); transition: all 0.2s; font-family: 'Montserrat', sans-serif; }
        .filter-tab:hover { border-color: rgba(212,175,106,0.3); color: #f0ece4; }
        .filter-tab.active { background: rgba(212,175,106,0.12); border-color: rgba(212,175,106,0.35); color: #d4af6a; }
        .btn-nueva { padding: 10px 18px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; white-space: nowrap; }
        .btn-nueva:hover { opacity: 0.9; transform: translateY(-1px); }
        .tabla-wrapper { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .tabla-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .tabla-titulo { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .tabla-count { font-size: 0.68rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; letter-spacing: 0.06em; }
        table { width: 100%; border-collapse: collapse; }
        thead th { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.25); text-align: left; padding: 12px 20px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        tbody tr { border-bottom: 1px solid rgba(255,255,255,0.03); transition: background 0.15s; cursor: pointer; }
        tbody tr:last-child { border-bottom: none; }
        tbody tr:hover { background: rgba(212,175,106,0.04); }
        tbody td { padding: 14px 20px; font-size: 0.78rem; color: rgba(240,236,228,0.7); vertical-align: middle; }
        .td-codigo { font-family: 'Cormorant Garamond', serif; font-size: 0.9rem; color: #d4af6a; }
        .td-cliente { font-weight: 500; color: #f0ece4; }
        .td-correo { font-size: 0.7rem; color: rgba(240,236,228,0.4); margin-top: 2px; }
        .estado-pill { display: inline-block; font-size: 0.62rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; }
        .acciones { display: flex; gap: 6px; }
        .btn-accion { padding: 5px 12px; border-radius: 6px; font-size: 0.65rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; border: 1px solid; font-family: 'Montserrat', sans-serif; transition: all 0.15s; }
        .btn-ver { background: rgba(212,175,106,0.08); border-color: rgba(212,175,106,0.25); color: #d4af6a; }
        .btn-ver:hover { background: rgba(212,175,106,0.16); }
        .btn-checkin { background: rgba(82,201,122,0.08); border-color: rgba(82,201,122,0.25); color: #52c97a; }
        .btn-checkin:hover { background: rgba(82,201,122,0.16); }
        .empty-state { padding: 60px 20px; text-align: center; color: rgba(240,236,228,0.25); font-size: 0.85rem; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal { background: #13131a; border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .modal::-webkit-scrollbar { width: 3px; }
        .modal::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); }
        .modal-header { padding: 24px 24px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: flex-start; justify-content: space-between; }
        .modal-codigo { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: #d4af6a; font-weight: 400; }
        .modal-cliente { font-size: 0.8rem; color: rgba(240,236,228,0.6); margin-top: 4px; }
        .modal-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); font-size: 1rem; transition: background 0.2s; flex-shrink: 0; }
        .modal-close:hover { background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 24px; }
        .modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
        .modal-field label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 4px; }
        .modal-field span { font-size: 0.82rem; color: #f0ece4; }
        .modal-actions { display: flex; gap: 10px; flex-wrap: wrap; padding: 16px 24px 24px; border-top: 1px solid rgba(212,175,106,0.08); }
        .modal-btn { flex: 1; min-width: 120px; padding: 11px 16px; border-radius: 8px; font-family: 'Montserrat', sans-serif; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; border: 1px solid; transition: all 0.2s; }
        .modal-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .modal-btn-primary { background: linear-gradient(135deg, #c9a84c, #d4af6a); border-color: transparent; color: #0a0a0a; }
        .modal-btn-secondary { background: rgba(82,201,122,0.08); border-color: rgba(82,201,122,0.25); color: #52c97a; }
        .modal-btn-secondary:hover:not(:disabled) { background: rgba(82,201,122,0.15); }
        .modal-btn-danger { background: rgba(212,100,100,0.08); border-color: rgba(212,100,100,0.25); color: #d46464; }
        .modal-btn-danger:hover:not(:disabled) { background: rgba(212,100,100,0.15); }
        .btn-buscar-habs { width: 100%; padding: 11px; border-radius: 8px; background: rgba(106,184,212,0.1); border: 1px solid rgba(106,184,212,0.25); font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #6ab8d4; margin-bottom: 14px; transition: all 0.2s; cursor: pointer; }
        .btn-buscar-habs:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-crear { width: 100%; padding: 13px; border-radius: 8px; border: none; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; transition: all 0.2s; cursor: pointer; }
      `}</style>

      <div className="page-root">
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="sidebar-logo-icon">G</div>
            <span className="sidebar-logo-text">Grand Hôtel</span>
          </div>
          <nav className="sidebar-nav">
            <div className="nav-section-label">Principal</div>
            {menuItems.slice(0, 1).map((item) => (
              <div key={item.label} className="nav-item" onClick={() => navigate(item.ruta)}>
                <span className="nav-icon">{item.icono}</span>
                <span className="nav-label">{item.label}</span>
              </div>
            ))}
            <div className="nav-section-label" style={{ marginTop: 12 }}>Operaciones</div>
            {menuItems.slice(1, 8).map((item) => (
              <div key={item.label}
                className={`nav-item ${item.ruta === '/personal/reservas' ? 'activo' : ''}`}
                onClick={() => navigate(item.ruta)}>
                <span className="nav-icon">{item.icono}</span>
                <span className="nav-label">{item.label}</span>
              </div>
            ))}
            <div className="nav-section-label" style={{ marginTop: 12 }}>Administración</div>
            {menuItems.slice(8).map((item) => (
              <div key={item.label} className="nav-item" onClick={() => navigate(item.ruta)}>
                <span className="nav-icon">{item.icono}</span>
                <span className="nav-label">{item.label}</span>
              </div>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-avatar">
                {perfil?.nombre_completo?.charAt(0).toUpperCase() ?? 'U'}
              </div>
              <div className="user-info">
                <div className="user-name">{perfil?.nombre_completo ?? 'Usuario'}</div>
                <div className="user-role">{perfil?.rol ?? 'Personal'}</div>
              </div>
            </div>
            <button className="btn-logout" onClick={handleCerrarSesion}>
              <span className="btn-logout-icon">⏻</span>
              <span className="btn-logout-text">Cerrar sesión</span>
            </button>
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <div className="toggle-btn" onClick={() => setSidebarAbierto(!sidebarAbierto)}>
              <div className="toggle-icon"><span /><span /><span /></div>
            </div>
            <div className="topbar-title">
              <h2>Reservas</h2>
              <p>Gestión de reservas del hotel</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Toolbar */}
            <div className="toolbar">
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input type="text" placeholder="Buscar por código o cliente..."
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
              <div className="filter-tabs">
                {[
                  { key: 'todos',      label: 'Todos'       },
                  { key: 'pendiente',  label: 'Pendientes'  },
                  { key: 'confirmada', label: 'Confirmadas' },
                  { key: 'en_estadia', label: 'En estadía'  },
                  { key: 'finalizada', label: 'Finalizadas' },
                  { key: 'cancelada',  label: 'Canceladas'  },
                ].map((f) => (
                  <button key={f.key}
                    className={`filter-tab ${filtroEstado === f.key ? 'active' : ''}`}
                    onClick={() => setFiltroEstado(f.key)}>
                    {f.label}
                  </button>
                ))}
              </div>
              <button className="btn-nueva" onClick={abrirModalNueva}>
                + Nueva reserva
              </button>
            </div>

            {/* Tabla */}
            <div className="tabla-wrapper">
              <div className="tabla-header">
                <span className="tabla-titulo">Lista de reservas</span>
                <span className="tabla-count">{reservasFiltradas.length} resultados</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cliente</th>
                    <th>Entrada</th>
                    <th>Salida</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Origen</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cargando ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 8 }).map((__, j) => (
                          <td key={j}>
                            <div className="skeleton" style={{ height: 14, width: '80%' }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : reservasFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className="empty-state">
                          {busqueda || filtroEstado !== 'todos'
                            ? 'No se encontraron reservas con ese criterio'
                            : 'No hay reservas registradas aún'}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    reservasFiltradas.map((r) => {
                      const ec = estadoConfig[r.estado] ?? estadoConfig.pendiente
                      return (
                        <tr key={r.reserva_id} onClick={() => setReservaSeleccionada(r)}>
                          <td className="td-codigo">{r.codigo_reserva}</td>
                          <td>
                            <div className="td-cliente">{r.cliente_nombre}</div>
                            <div className="td-correo">{r.cliente_correo}</div>
                          </td>
                          <td>{r.fecha_entrada}</td>
                          <td>{r.fecha_salida}</td>
                          <td style={{ color: '#d4af6a', fontFamily: 'Cormorant Garamond, serif', fontSize: '0.95rem' }}>
                            Bs. {r.total_estimado}
                          </td>
                          <td>
                            <span className="estado-pill" style={{ background: ec.bg, color: ec.text }}>
                              {ec.label}
                            </span>
                          </td>
                          <td style={{ textTransform: 'capitalize', fontSize: '0.72rem' }}>
                            {r.origen}
                          </td>
                          <td>
                            <div className="acciones" onClick={(e) => e.stopPropagation()}>
                              <button className="btn-accion btn-ver"
                                onClick={() => setReservaSeleccionada(r)}>
                                Ver
                              </button>
                              {r.estado === 'confirmada' && (
                                <button className="btn-accion btn-checkin"
                                  onClick={() => navigate('/personal/checkin')}>
                                  Check-in
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL DETALLE */}
      {reservaSeleccionada && (
        <div className="modal-overlay" onClick={() => setReservaSeleccionada(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-codigo">{reservaSeleccionada.codigo_reserva}</div>
                <div className="modal-cliente">
                  {reservaSeleccionada.cliente_nombre} · {reservaSeleccionada.cliente_correo}
                </div>
              </div>
              <button className="modal-close" onClick={() => setReservaSeleccionada(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-field">
                  <label>Fecha entrada</label>
                  <span>{reservaSeleccionada.fecha_entrada}</span>
                </div>
                <div className="modal-field">
                  <label>Fecha salida</label>
                  <span>{reservaSeleccionada.fecha_salida}</span>
                </div>
                <div className="modal-field">
                  <label>Estado</label>
                  <span style={{ color: estadoConfig[reservaSeleccionada.estado]?.text }}>
                    {estadoConfig[reservaSeleccionada.estado]?.label}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Total estimado</label>
                  <span style={{ color: '#d4af6a', fontSize: '1rem' }}>
                    Bs. {reservaSeleccionada.total_estimado}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Origen</label>
                  <span style={{ textTransform: 'capitalize' }}>{reservaSeleccionada.origen}</span>
                </div>
                <div className="modal-field">
                  <label>Habitaciones</label>
                  <span>{reservaSeleccionada.cantidad_habitaciones}</span>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              {reservaSeleccionada.estado === 'pendiente' && (
                <button className="modal-btn modal-btn-primary"
                  disabled={procesando}
                  onClick={() => handleConfirmar(reservaSeleccionada.reserva_id)}>
                  {procesando ? 'Procesando...' : 'Confirmar reserva'}
                </button>
              )}
              {reservaSeleccionada.estado === 'confirmada' && (
                <button className="modal-btn modal-btn-secondary"
                  onClick={() => navigate('/personal/checkin')}>
                  Ir a check-in
                </button>
              )}
              {['pendiente', 'confirmada'].includes(reservaSeleccionada.estado) && (
                <button className="modal-btn modal-btn-danger"
                  disabled={procesando}
                  onClick={() => handleCancelar(reservaSeleccionada.reserva_id)}>
                  {procesando ? 'Procesando...' : 'Cancelar reserva'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA RESERVA */}
      {modalNueva && (
        <div className="modal-overlay"
          onClick={() => !procesandoNueva && !exitoNueva && setModalNueva(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-codigo">Nueva reserva</div>
                <div className="modal-cliente">Registro desde recepción</div>
              </div>
              {!procesandoNueva && !exitoNueva && (
                <button className="modal-close" onClick={() => setModalNueva(false)}>✕</button>
              )}
            </div>
            <div className="modal-body">
              {exitoNueva ? (
                <div style={{ textAlign: 'center', padding: '32px 20px' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(82,201,122,0.12)', border: '2px solid rgba(82,201,122,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '1.4rem' }}>✓</div>
                  <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.6rem', color: '#52c97a', marginBottom: 6 }}>Reserva creada</div>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(240,236,228,0.4)' }}>La reserva fue registrada correctamente</div>
                </div>
              ) : (
                <>
                  {errorNueva && (
                    <div className="error-box" style={{ marginBottom: 16 }}>{errorNueva}</div>
                  )}

                  {/* Cliente */}
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>Cliente</label>
                    <select style={inputStyle} value={formClienteId}
                      onChange={(e) => setFormClienteId(e.target.value)}>
                      <option value="">Seleccionar cliente...</option>
                      {clientes.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.usuarios?.nombre_completo} — {c.tipo_documento} {c.numero_documento}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Fechas */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                    <div>
                      <label style={labelStyle}>Fecha entrada</label>
                      <input type="date" style={inputStyle} value={formFechaEntrada}
                        onChange={(e) => { setFormFechaEntrada(e.target.value); setHabitacionesDisp([]) }} />
                    </div>
                    <div>
                      <label style={labelStyle}>Fecha salida</label>
                      <input type="date" style={inputStyle} value={formFechaSalida}
                        onChange={(e) => { setFormFechaSalida(e.target.value); setHabitacionesDisp([]) }} />
                    </div>
                  </div>

                  {/* Huéspedes */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                    <div>
                      <label style={labelStyle}>Adultos</label>
                      <input type="number" min={1} style={inputStyle} value={formAdultos}
                        onChange={(e) => setFormAdultos(Number(e.target.value))} />
                    </div>
                    <div>
                      <label style={labelStyle}>Niños</label>
                      <input type="number" min={0} style={inputStyle} value={formNinos}
                        onChange={(e) => setFormNinos(Number(e.target.value))} />
                    </div>
                  </div>

                  {/* Buscar habitaciones */}
                  <button className="btn-buscar-habs"
                    disabled={!formFechaEntrada || !formFechaSalida || buscandoHabs}
                    onClick={buscarHabitacionesDisp}>
                    {buscandoHabs ? 'Buscando...' : '🔍 Buscar habitaciones disponibles'}
                  </button>

                  {/* Habitaciones disponibles */}
                  {habitacionesDisp.length > 0 && (
                    <div style={{ marginBottom: 14 }}>
                      <label style={labelStyle}>Habitación disponible</label>
                      <select style={inputStyle} value={formHabitacionId}
                        onChange={(e) => setFormHabitacionId(e.target.value)}>
                        <option value="">Seleccionar habitación...</option>
                        {habitacionesDisp.map((h: any) => (
                          <option key={h.habitacion_id ?? h.id} value={h.habitacion_id ?? h.id}>
                            Hab. {h.numero} — {h.nombre_tipo ?? h.tipo} · Bs. {h.precio_base ?? h.precio} / noche
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {habitacionesDisp.length === 0 && formFechaEntrada && formFechaSalida && !buscandoHabs && (
                    <div style={{ padding: '12px 14px', background: 'rgba(212,175,106,0.06)', border: '1px solid rgba(212,175,106,0.15)', borderRadius: 8, fontSize: '0.75rem', color: 'rgba(212,175,106,0.7)', marginBottom: 14 }}>
                      Presiona el botón para buscar habitaciones disponibles.
                    </div>
                  )}

                  {/* Observaciones */}
                  <div style={{ marginBottom: 16 }}>
                    <label style={labelStyle}>Observaciones (opcional)</label>
                    <textarea
                      style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
                      placeholder="Notas adicionales..."
                      value={formObservaciones}
                      onChange={(e) => setFormObservaciones(e.target.value)}
                    />
                  </div>

                  <button className="btn-crear"
                    disabled={!formClienteId || !formHabitacionId || !formFechaEntrada || !formFechaSalida || procesandoNueva}
                    style={{
                      background: !formClienteId || !formHabitacionId || procesandoNueva
                        ? 'rgba(212,175,106,0.2)'
                        : 'linear-gradient(135deg, #c9a84c, #d4af6a)',
                      opacity: !formClienteId || !formHabitacionId || procesandoNueva ? 0.6 : 1,
                      cursor: !formClienteId || !formHabitacionId || procesandoNueva ? 'not-allowed' : 'pointer',
                    }}
                    onClick={handleCrearReserva}>
                    {procesandoNueva ? 'Creando reserva...' : 'Crear reserva'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Reservas