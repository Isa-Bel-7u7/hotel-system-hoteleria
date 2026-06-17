import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getReservasEnEstadia, getPersonalActual, registrarCheckout } from '../../services/api'

type ReservaEstadia = {
  id: string
  codigo_reserva: string
  fecha_entrada: string
  fecha_salida: string
  cantidad_adultos: number
  cantidad_ninos: number
  estado: string
  total_estimado: number
  clientes: {
    id: string
    tipo_documento: string
    numero_documento: string
    usuarios: { nombre_completo: string; correo: string; telefono: string }
  }
  detalle_reserva: {
    id: string
    estado: string
    precio_noche: number
    noches: number
    habitaciones: {
      id: string
      numero: string
      piso: number
      tipos_habitacion: { nombre: string }
    }
  }[]
  pagos: { id: string; monto: number; estado: string; tipo_pago: string }[]
  checkin: { id: string }[]
}

type Paso = 'buscar' | 'revisar' | 'confirmar' | 'completado'

const Checkout = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [estadias, setEstadias] = useState<ReservaEstadia[]>([])
  const [personalList, setPersonalList] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [seleccionada, setSeleccionada] = useState<ReservaEstadia | null>(null)
  const [paso, setPaso] = useState<Paso>('buscar')
  const [cargosExtra, setCargosExtra] = useState(0)
  const [descuento, setDescuento] = useState(0)
  const [observaciones, setObservaciones] = useState('')
  const [saldoVerificado, setSaldoVerificado] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      setCargando(true)
      const [estadiasData, personalData] = await Promise.all([
        getReservasEnEstadia(),
        getPersonalActual(),
      ])
      setEstadias(estadiasData as ReservaEstadia[])
      setPersonalList(personalData)
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las estadías activas.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const filtradas = estadias.filter((o) =>
    o.codigo_reserva?.toLowerCase().includes(busqueda.toLowerCase()) ||
    o.clientes?.usuarios?.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase())
  )

  const seleccionar = (o: ReservaEstadia) => {
    setSeleccionada(o)
    setPaso('revisar')
    setCargosExtra(0)
    setDescuento(0)
    setObservaciones('')
    setSaldoVerificado(false)
    setError(null)
  }

  const resetear = () => {
    setSeleccionada(null)
    setPaso('buscar')
    setBusqueda('')
    setCargosExtra(0)
    setDescuento(0)
    setObservaciones('')
    setSaldoVerificado(false)
    setError(null)
  }

  const getTotalPagado = (r: ReservaEstadia) =>
    (r.pagos ?? [])
      .filter((p) => p.estado === 'aprobado' && p.tipo_pago !== 'reembolso')
      .reduce((s, p) => s + Number(p.monto), 0)

  const totalFinal = seleccionada
    ? Number(seleccionada.total_estimado) + cargosExtra - descuento
    : 0

  const saldoPendiente = seleccionada
    ? Math.max(0, totalFinal - getTotalPagado(seleccionada))
    : 0

  const getHabitacion = (r: ReservaEstadia) =>
    r.detalle_reserva?.[0]?.habitaciones

  const getCheckinId = (r: ReservaEstadia) =>
    r.checkin?.[0]?.id ?? null

  const getCajeroId = () => {
    const caj = personalList.find((p: any) =>
      p.usuarios?.nombre_completo === perfil?.nombre_completo
    )
    return caj?.id ?? personalList[0]?.id ?? null
  }

  const handleCheckout = async () => {
    if (!seleccionada) return
    setProcesando(true)
    setError(null)
    try {
      const checkinId = getCheckinId(seleccionada)
      const cajeroId = getCajeroId()
      await registrarCheckout({
        reservaId: seleccionada.id,
        checkinId: checkinId ?? '',
        cajeroId,
        cargosExtra,
        descuento,
        observaciones,
      })
      setPaso('completado')
      await cargarDatos()
    } catch (err: any) {
      setError(err?.message ?? 'Error al registrar el check-out.')
    } finally {
      setProcesando(false)
    }
  }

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
        .pasos-bar { display: flex; align-items: center; margin-bottom: 32px; }
        .paso-item { display: flex; align-items: center; gap: 10px; }
        .paso-circulo { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; border: 1.5px solid; transition: all 0.3s; flex-shrink: 0; }
        .paso-label { font-size: 0.7rem; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; transition: color 0.3s; white-space: nowrap; }
        .paso-linea { flex: 1; height: 1px; background: rgba(212,175,106,0.15); margin: 0 12px; min-width: 24px; }
        .paso-activo .paso-circulo { background: rgba(212,175,106,0.15); border-color: #d4af6a; color: #d4af6a; }
        .paso-activo .paso-label { color: #d4af6a; }
        .paso-completado .paso-circulo { background: rgba(82,201,122,0.15); border-color: #52c97a; color: #52c97a; }
        .paso-completado .paso-label { color: #52c97a; }
        .paso-inactivo .paso-circulo { background: transparent; border-color: rgba(240,236,228,0.1); color: rgba(240,236,228,0.2); }
        .paso-inactivo .paso-label { color: rgba(240,236,228,0.2); }
        .layout-dos { display: grid; grid-template-columns: 1fr 1.3fr; gap: 20px; }
        @media (max-width: 1000px) { .layout-dos { grid-template-columns: 1fr; } }
        .panel { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .panel-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .panel-title { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .panel-badge { font-size: 0.65rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; }
        .panel-body { padding: 16px 20px; }
        .search-box { position: relative; margin-bottom: 16px; }
        .search-box input { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 12px 16px 12px 42px; font-family: 'Montserrat', sans-serif; font-size: 0.85rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.2); }
        .search-box input:focus { border-color: rgba(212,175,106,0.5); }
        .search-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); }
        .estadia-item { padding: 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.04); margin-bottom: 8px; cursor: pointer; transition: all 0.2s; }
        .estadia-item:hover { border-color: rgba(212,175,106,0.25); background: rgba(212,175,106,0.04); }
        .estadia-item:last-child { margin-bottom: 0; }
        .est-codigo { font-family: 'Cormorant Garamond', serif; font-size: 0.95rem; color: #d4af6a; margin-bottom: 3px; }
        .est-cliente { font-size: 0.8rem; font-weight: 500; color: #f0ece4; margin-bottom: 2px; }
        .est-detalle { font-size: 0.7rem; color: rgba(240,236,228,0.4); }
        .empty-list { padding: 32px; text-align: center; color: rgba(240,236,228,0.25); font-size: 0.8rem; }
        .ver-field label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 4px; }
        .ver-field span { font-size: 0.82rem; color: #f0ece4; }
        .resumen-fin { background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 10px; padding: 16px; margin-bottom: 20px; }
        .fin-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.04); }
        .fin-row:last-child { border-bottom: none; }
        .fin-label { font-size: 0.72rem; color: rgba(240,236,228,0.45); }
        .fin-valor { font-size: 0.85rem; color: #f0ece4; font-weight: 500; }
        .fin-row.total .fin-label { font-size: 0.78rem; font-weight: 600; color: rgba(240,236,228,0.7); }
        .fin-row.total .fin-valor { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #d4af6a; }
        .fin-row.saldo .fin-valor { color: #e05252; }
        .fin-row.pagado .fin-valor { color: #52c97a; }
        .num-input-group { margin-bottom: 14px; }
        .num-input-group label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 6px; }
        .num-input { width: 100%; background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.85rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .num-input:focus { border-color: rgba(212,175,106,0.4); }
        .obs-input { width: 100%; background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; font-weight: 300; color: #f0ece4; outline: none; resize: vertical; min-height: 72px; transition: border-color 0.3s; }
        .obs-input:focus { border-color: rgba(212,175,106,0.4); }
        .obs-input::placeholder { color: rgba(240,236,228,0.2); }
        .alerta-saldo { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.25); border-radius: 8px; margin-bottom: 14px; font-size: 0.75rem; color: #e05252; }
        .check-item { display: flex; align-items: center; gap: 12px; padding: 13px; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.04); border-radius: 8px; cursor: pointer; transition: all 0.2s; }
        .check-item:hover { border-color: rgba(212,175,106,0.2); }
        .check-item.checked { border-color: rgba(82,201,122,0.3); background: rgba(82,201,122,0.04); }
        .check-box { width: 20px; height: 20px; border-radius: 6px; border: 1.5px solid rgba(240,236,228,0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s; font-size: 0.75rem; }
        .check-item.checked .check-box { background: rgba(82,201,122,0.2); border-color: #52c97a; color: #52c97a; }
        .check-text { font-size: 0.78rem; color: rgba(240,236,228,0.7); }
        .check-item.checked .check-text { color: #f0ece4; }
        .btn-primary { width: 100%; padding: 14px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; margin-top: 16px; }
        .btn-primary:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-secondary { width: 100%; padding: 12px; border-radius: 8px; background: transparent; border: 1px solid rgba(240,236,228,0.1); cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(240,236,228,0.4); transition: all 0.2s; margin-top: 8px; }
        .btn-secondary:hover { border-color: rgba(240,236,228,0.25); color: rgba(240,236,228,0.7); }
        .completado-card { background: #13131a; border: 1px solid rgba(106,184,212,0.3); border-radius: 16px; padding: 48px 32px; text-align: center; max-width: 480px; margin: 0 auto; }
        .completado-icon { width: 72px; height: 72px; border-radius: 50%; background: rgba(106,184,212,0.12); border: 2px solid rgba(106,184,212,0.4); display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; font-size: 1.8rem; }
        .completado-titulo { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 300; color: #6ab8d4; margin-bottom: 8px; }
        .completado-sub { font-size: 0.78rem; color: rgba(240,236,228,0.45); letter-spacing: 0.06em; margin-bottom: 32px; }
        .completado-info { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 10px; padding: 20px; margin-bottom: 24px; text-align: left; }
        .completado-row { display: flex; justify-content: space-between; align-items: center; padding: 7px 0; border-bottom: 1px solid rgba(255,255,255,0.04); }
        .completado-row:last-child { border-bottom: none; }
        .completado-row label { font-size: 0.65rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(240,236,228,0.3); }
        .completado-row span { font-size: 0.82rem; color: #f0ece4; }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; font-size: 0.78rem; color: #e05252; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes shimmerText { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        .loading-text { background: linear-gradient(90deg, #c9a84c, #f0e0a0, #c9a84c); background-size: 200% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; animation: shimmerText 1.5s linear infinite; }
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
                className={`nav-item ${item.ruta === '/personal/checkout' ? 'activo' : ''}`}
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
              <h2>Check-out</h2>
              <p>Registro de salida de huéspedes</p>
            </div>
          </div>

          <div className="content">
            {/* Pasos */}
            <div className="pasos-bar">
              {[
                { key: 'buscar',     num: '1', label: 'Buscar estadía'  },
                { key: 'revisar',    num: '2', label: 'Revisar cargos'  },
                { key: 'confirmar',  num: '3', label: 'Confirmar'       },
                { key: 'completado', num: '✓', label: 'Completado'      },
              ].map((p, i, arr) => {
                const orden = ['buscar', 'revisar', 'confirmar', 'completado']
                const idxActual = orden.indexOf(paso)
                const idxItem   = orden.indexOf(p.key)
                const cls = idxItem < idxActual ? 'paso-completado' : idxItem === idxActual ? 'paso-activo' : 'paso-inactivo'
                return (
                  <div key={p.key} style={{ display: 'flex', alignItems: 'center', flex: i < arr.length - 1 ? 1 : 'none' }}>
                    <div className={`paso-item ${cls}`}>
                      <div className="paso-circulo">{idxItem < idxActual ? '✓' : p.num}</div>
                      <div className="paso-label">{p.label}</div>
                    </div>
                    {i < arr.length - 1 && <div className="paso-linea" />}
                  </div>
                )
              })}
            </div>

            {error && <div className="error-box">{error}</div>}

            {/* PASO 1: Buscar */}
            {paso === 'buscar' && (
              <div className="layout-dos">
                <div className="panel">
                  <div className="panel-header">
                    <span className="panel-title">Buscar estadía activa</span>
                  </div>
                  <div className="panel-body">
                    <div className="search-box">
                      <span className="search-icon">🔍</span>
                      <input
                        type="text"
                        placeholder="Código o nombre del cliente..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        autoFocus
                      />
                    </div>
                    {cargando ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} style={{ marginBottom: 8 }}>
                          <div className="skeleton" style={{ height: 80, borderRadius: 8 }} />
                        </div>
                      ))
                    ) : filtradas.length === 0 ? (
                      <div className="empty-list">
                        {busqueda ? 'No se encontraron estadías' : 'No hay estadías activas'}
                      </div>
                    ) : (
                      filtradas.map((o) => (
                        <div key={o.id} className="estadia-item" onClick={() => seleccionar(o)}>
                          <div className="est-codigo">{o.codigo_reserva}</div>
                          <div className="est-cliente">{o.clientes?.usuarios?.nombre_completo}</div>
                          <div className="est-detalle">
                            Hab. {getHabitacion(o)?.numero ?? '—'} · Salida: {o.fecha_salida}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <span className="panel-title">Salidas pendientes</span>
                    <span className="panel-badge">{estadias.length} estadías</span>
                  </div>
                  <div className="panel-body">
                    {cargando ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} style={{ marginBottom: 8 }}>
                          <div className="skeleton" style={{ height: 80, borderRadius: 8 }} />
                        </div>
                      ))
                    ) : estadias.length === 0 ? (
                      <div className="empty-list">No hay estadías activas</div>
                    ) : (
                      estadias.map((o) => {
                        const pagado = getTotalPagado(o)
                        const saldo = Math.max(0, Number(o.total_estimado) - pagado)
                        return (
                          <div key={o.id} className="estadia-item" onClick={() => seleccionar(o)}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div>
                                <div className="est-codigo">{o.codigo_reserva}</div>
                                <div className="est-cliente">{o.clientes?.usuarios?.nombre_completo}</div>
                                <div className="est-detalle">Hab. {getHabitacion(o)?.numero ?? '—'} · {o.fecha_entrada} → {o.fecha_salida}</div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1rem', color: saldo > 0 ? '#e05252' : '#52c97a' }}>
                                  {saldo > 0 ? `Saldo: Bs. ${saldo}` : 'Pagado ✓'}
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* PASO 2: Revisar */}
            {paso === 'revisar' && seleccionada && (
              <div className="layout-dos">
                <div className="panel">
                  <div className="panel-header">
                    <span className="panel-title">Datos de la estadía</span>
                    <span className="panel-badge">{seleccionada.codigo_reserva}</span>
                  </div>
                  <div className="panel-body">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                      {[
                        { label: 'Cliente',    val: seleccionada.clientes?.usuarios?.nombre_completo },
                        { label: 'Habitación', val: `${getHabitacion(seleccionada)?.numero ?? '—'} — ${getHabitacion(seleccionada)?.tipos_habitacion?.nombre ?? ''}` },
                        { label: 'Entrada',    val: seleccionada.fecha_entrada },
                        { label: 'Salida',     val: seleccionada.fecha_salida  },
                        { label: 'Huéspedes',  val: `${seleccionada.cantidad_adultos} adultos, ${seleccionada.cantidad_ninos} niños` },
                        { label: 'Total',      val: `Bs. ${seleccionada.total_estimado}` },
                      ].map((f) => (
                        <div key={f.label} className="ver-field">
                          <label>{f.label}</label>
                          <span style={{ color: f.label === 'Total' ? '#d4af6a' : '#f0ece4' }}>{f.val}</span>
                        </div>
                      ))}
                    </div>
                    <button className="btn-secondary" onClick={resetear}>← Volver</button>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <span className="panel-title">Resumen de cargos</span>
                  </div>
                  <div className="panel-body">
                    {saldoPendiente > 0 && (
                      <div className="alerta-saldo">
                        ⚠ Saldo pendiente de Bs. {saldoPendiente}
                      </div>
                    )}

                    <div className="resumen-fin">
                      <div className="fin-row">
                        <span className="fin-label">Total reserva</span>
                        <span className="fin-valor">Bs. {seleccionada.total_estimado}</span>
                      </div>
                      <div className="fin-row">
                        <span className="fin-label">Cargos extra</span>
                        <span className="fin-valor">+ Bs. {cargosExtra}</span>
                      </div>
                      <div className="fin-row">
                        <span className="fin-label">Descuento</span>
                        <span className="fin-valor">- Bs. {descuento}</span>
                      </div>
                      <div className="fin-row total">
                        <span className="fin-label">Total final</span>
                        <span className="fin-valor">Bs. {totalFinal}</span>
                      </div>
                      <div className="fin-row pagado">
                        <span className="fin-label">Ya pagado</span>
                        <span className="fin-valor">Bs. {getTotalPagado(seleccionada)}</span>
                      </div>
                      {saldoPendiente > 0 && (
                        <div className="fin-row saldo">
                          <span className="fin-label">Saldo a cobrar</span>
                          <span className="fin-valor">Bs. {saldoPendiente}</span>
                        </div>
                      )}
                    </div>

                    <div className="num-input-group">
                      <label>Cargos extra (Bs.)</label>
                      <input type="number" className="num-input" value={cargosExtra} min={0}
                        onChange={(e) => setCargosExtra(Math.max(0, Number(e.target.value)))} />
                    </div>
                    <div className="num-input-group">
                      <label>Descuento (Bs.)</label>
                      <input type="number" className="num-input" value={descuento} min={0}
                        onChange={(e) => setDescuento(Math.max(0, Number(e.target.value)))} />
                    </div>
                    <div className="num-input-group">
                      <label>Observaciones</label>
                      <textarea className="obs-input" placeholder="Notas del check-out..."
                        value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
                    </div>

                    <button className="btn-primary" onClick={() => setPaso('confirmar')}>
                      Continuar →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 3: Confirmar */}
            {paso === 'confirmar' && seleccionada && (
              <div style={{ maxWidth: 560, margin: '0 auto' }}>
                <div className="panel">
                  <div className="panel-header">
                    <span className="panel-title">Confirmar check-out</span>
                  </div>
                  <div className="panel-body">
                    <div style={{ textAlign: 'center', padding: '20px 0 16px' }}>
                      <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '3rem', color: '#6ab8d4', lineHeight: 1 }}>
                        {getHabitacion(seleccionada)?.numero ?? '—'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'rgba(240,236,228,0.4)', marginTop: 4 }}>
                        {seleccionada.clientes?.usuarios?.nombre_completo}
                      </div>
                    </div>

                    <div className="resumen-fin" style={{ marginBottom: 16 }}>
                      <div className="fin-row total">
                        <span className="fin-label">Total final</span>
                        <span className="fin-valor">Bs. {totalFinal}</span>
                      </div>
                      {saldoPendiente > 0 ? (
                        <div className="fin-row saldo">
                          <span className="fin-label">Saldo a cobrar</span>
                          <span className="fin-valor">Bs. {saldoPendiente}</span>
                        </div>
                      ) : (
                        <div className="fin-row pagado">
                          <span className="fin-label">Estado de pago</span>
                          <span className="fin-valor">Pagado ✓</span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`check-item ${saldoVerificado ? 'checked' : ''}`}
                      onClick={() => setSaldoVerificado(!saldoVerificado)}
                    >
                      <div className="check-box">{saldoVerificado ? '✓' : ''}</div>
                      <span className="check-text">
                        {saldoPendiente > 0
                          ? `Saldo de Bs. ${saldoPendiente} cobrado o autorizado`
                          : 'Saldo verificado — pagado en su totalidad'}
                      </span>
                    </div>

                    <div style={{ padding: '12px 14px', background: 'rgba(106,184,212,0.06)', border: '1px solid rgba(106,184,212,0.2)', borderRadius: 8, fontSize: '0.75rem', color: 'rgba(240,236,228,0.6)', marginTop: 12 }}>
                      La habitación pasará a <strong style={{ color: '#d4af6a' }}>limpieza</strong> y la reserva quedará <strong style={{ color: '#d4af6a' }}>finalizada</strong>.
                    </div>

                    <button
                      className="btn-primary"
                      disabled={!saldoVerificado || procesando}
                      onClick={handleCheckout}
                    >
                      {procesando
                        ? <span className="loading-text">Procesando check-out...</span>
                        : '↗ Confirmar check-out'
                      }
                    </button>
                    <button className="btn-secondary" onClick={() => setPaso('revisar')}>
                      ← Volver
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 4: Completado */}
            {paso === 'completado' && seleccionada && (
              <div className="completado-card">
                <div className="completado-icon">↗</div>
                <div className="completado-titulo">Check-out realizado</div>
                <div className="completado-sub">La habitación pasará a limpieza en breve</div>
                <div className="completado-info">
                  {[
                    { label: 'Huésped',     val: seleccionada.clientes?.usuarios?.nombre_completo },
                    { label: 'Habitación',  val: `${getHabitacion(seleccionada)?.numero ?? '—'}` },
                    { label: 'Total final', val: `Bs. ${totalFinal}` },
                    { label: 'Estado hab.', val: 'Enviada a limpieza' },
                  ].map((r) => (
                    <div key={r.label} className="completado-row">
                      <label>{r.label}</label>
                      <span style={{ color: r.label === 'Total final' ? '#d4af6a' : r.label === 'Estado hab.' ? '#a06ad4' : '#f0ece4' }}>
                        {r.val}
                      </span>
                    </div>
                  ))}
                </div>
                <button className="btn-primary" onClick={resetear}>Nuevo check-out</button>
                <button className="btn-secondary" onClick={() => navigate('/personal/dashboard')}>
                  Ir al dashboard
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  )
}

export default Checkout