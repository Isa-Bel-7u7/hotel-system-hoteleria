import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getPagos, getMetodosPago, getReservasConSaldo, registrarPago } from '../../services/api'

const estadoConfig: Record<string, { bg: string; text: string }> = {
  aprobado:  { bg: 'rgba(82,201,122,0.1)',  text: '#52c97a' },
  pendiente: { bg: 'rgba(212,175,106,0.1)', text: '#d4af6a' },
  rechazado: { bg: 'rgba(224,82,82,0.1)',   text: '#e05252' },
  anulado:   { bg: 'rgba(150,150,160,0.1)', text: '#9696a0' },
}

const tipoLabel: Record<string, string> = {
  anticipo:    'Anticipo',
  pago_total:  'Pago total',
  saldo:       'Saldo',
  cargo_extra: 'Cargo extra',
  reembolso:   'Reembolso',
}

type Pago = {
  id: string
  monto: number
  moneda: string
  tipo_pago: string
  estado: string
  referencia: string
  fecha_pago: string
  observaciones: string
  reservas: {
    id: string
    codigo_reserva: string
    clientes: { usuarios: { nombre_completo: string } }
  }
  metodos_pago: { nombre: string }
}

type Reserva = {
  id: string
  codigo_reserva: string
  total_estimado: number
  clientes: { usuarios: { nombre_completo: string } }
}

type MetodoPago = { id: string; nombre: string }

const Pagos = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [pagos, setPagos] = useState<Pago[]>([])
  const [reservasSaldo, setReservasSaldo] = useState<Reserva[]>([])
  const [metodos, setMetodos] = useState<MetodoPago[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [pagoSeleccionado, setPagoSeleccionado] = useState<Pago | null>(null)
  const [modalNuevo, setModalNuevo] = useState(false)
  const [formReserva, setFormReserva] = useState('')
  const [formMonto, setFormMonto] = useState('')
  const [formMetodo, setFormMetodo] = useState('')
  const [formTipo, setFormTipo] = useState('anticipo')
  const [formReferencia, setFormReferencia] = useState('')
  const [procesando, setProcesando] = useState(false)
  const [exito, setExito] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      setCargando(true)
      const [pagosData, reservasData, metodosData] = await Promise.all([
        getPagos(),
        getReservasConSaldo(),
        getMetodosPago(),
      ])
      setPagos(pagosData as Pago[])
      setReservasSaldo(reservasData as Reserva[])
      setMetodos(metodosData as MetodoPago[])
      if (metodosData.length > 0) setFormMetodo((metodosData[0] as MetodoPago).id)
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar los datos de pagos.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const pagosFiltrados = pagos.filter((p) => {
    const matchBusqueda =
      p.reservas?.codigo_reserva?.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.reservas?.clientes?.usuarios?.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.referencia?.toLowerCase().includes(busqueda.toLowerCase())
    const matchEstado = filtroEstado === 'todos' || p.estado === filtroEstado
    return matchBusqueda && matchEstado
  })

  const totalAprobado = pagos
    .filter((p) => p.estado === 'aprobado')
    .reduce((s, p) => s + Number(p.monto), 0)

  const hoy = new Date().toISOString().split('T')[0]
  const totalHoy = pagos
    .filter((p) => p.estado === 'aprobado' && p.fecha_pago?.startsWith(hoy))
    .reduce((s, p) => s + Number(p.monto), 0)

  const handleRegistrarPago = async () => {
    if (!formReserva || !formMonto || !formMetodo) return
    setProcesando(true)
    setError(null)
    try {
      await registrarPago({
        reservaId: formReserva,
        metodoPagoId: formMetodo,
        monto: Number(formMonto),
        tipoPago: formTipo,
        referencia: formReferencia || undefined,
      })
      setExito(true)
      await cargarDatos()
      setTimeout(() => {
        setExito(false)
        setModalNuevo(false)
        setFormReserva('')
        setFormMonto('')
        setFormTipo('anticipo')
        setFormReferencia('')
      }, 2000)
    } catch (err: any) {
      setError(err?.message ?? 'Error al registrar el pago.')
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
        .metrics { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 24px; }
        .metric-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; padding: 20px; }
        .metric-label { font-size: 0.65rem; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); margin-bottom: 8px; }
        .metric-value { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 300; line-height: 1; margin-bottom: 4px; }
        .metric-sub { font-size: 0.68rem; color: rgba(240,236,228,0.3); }
        .layout { display: grid; grid-template-columns: 1fr 300px; gap: 20px; }
        @media (max-width: 1100px) { .layout { grid-template-columns: 1fr; } }
        .panel { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .panel-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .panel-title { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .panel-badge { font-size: 0.65rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; }
        .panel-body { padding: 16px 20px; }
        .toolbar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
        .search-box { flex: 1; min-width: 160px; position: relative; }
        .search-box input { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 9px 14px 9px 36px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); font-size: 0.8rem; }
        .filter-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
        .filter-tab { padding: 7px 12px; border-radius: 8px; font-size: 0.68rem; font-weight: 500; cursor: pointer; border: 1px solid rgba(212,175,106,0.15); background: transparent; color: rgba(240,236,228,0.4); transition: all 0.2s; font-family: 'Montserrat', sans-serif; }
        .filter-tab:hover { border-color: rgba(212,175,106,0.3); color: #f0ece4; }
        .filter-tab.active { background: rgba(212,175,106,0.12); border-color: rgba(212,175,106,0.35); color: #d4af6a; }
        .btn-nuevo { padding: 9px 18px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; white-space: nowrap; }
        .btn-nuevo:hover { opacity: 0.9; transform: translateY(-1px); }
        table { width: 100%; border-collapse: collapse; }
        thead th { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.25); text-align: left; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        tbody tr { border-bottom: 1px solid rgba(255,255,255,0.03); transition: background 0.15s; cursor: pointer; }
        tbody tr:last-child { border-bottom: none; }
        tbody tr:hover { background: rgba(212,175,106,0.04); }
        tbody td { padding: 12px 16px; font-size: 0.76rem; color: rgba(240,236,228,0.7); vertical-align: middle; }
        .td-reserva { font-family: 'Cormorant Garamond', serif; font-size: 0.88rem; color: #d4af6a; }
        .td-monto { font-family: 'Cormorant Garamond', serif; font-size: 1rem; color: #f0ece4; }
        .estado-pill { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 9px; border-radius: 20px; }
        .empty-state { padding: 48px; text-align: center; color: rgba(240,236,228,0.2); font-size: 0.82rem; }
        .saldo-item { padding: 14px; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.04); border-radius: 8px; margin-bottom: 10px; cursor: pointer; transition: all 0.2s; }
        .saldo-item:hover { border-color: rgba(212,175,106,0.2); }
        .saldo-item:last-child { margin-bottom: 0; }
        .saldo-codigo { font-family: 'Cormorant Garamond', serif; font-size: 0.9rem; color: #d4af6a; margin-bottom: 3px; }
        .saldo-cliente { font-size: 0.75rem; color: #f0ece4; font-weight: 500; margin-bottom: 8px; }
        .saldo-total { font-size: 0.7rem; color: rgba(240,236,228,0.4); }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal { background: #13131a; border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; width: 100%; max-width: 460px; max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .modal::-webkit-scrollbar { width: 3px; }
        .modal::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); }
        .modal-header { padding: 22px 22px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: center; justify-content: space-between; }
        .modal-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: #d4af6a; font-weight: 300; }
        .modal-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); transition: background 0.2s; }
        .modal-close:hover { background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 22px 22px; }
        .form-group { margin-bottom: 16px; }
        .form-group label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); display: block; margin-bottom: 7px; }
        .form-input, .form-select { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 11px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.82rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .form-input::placeholder { color: rgba(240,236,228,0.2); }
        .form-input:focus, .form-select:focus { border-color: rgba(212,175,106,0.5); }
        .form-select option { background: #1a1a22; color: #f0ece4; }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .btn-primary { width: 100%; padding: 13px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; margin-top: 8px; }
        .btn-primary:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .detalle-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .detalle-field label { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 3px; }
        .detalle-field span { font-size: 0.8rem; color: #f0ece4; }
        .detalle-field.full { grid-column: 1 / -1; }
        .exito-card { text-align: center; padding: 32px 20px; }
        .exito-icon { width: 56px; height: 56px; border-radius: 50%; background: rgba(82,201,122,0.12); border: 2px solid rgba(82,201,122,0.4); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 1.4rem; }
        .exito-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; color: #52c97a; margin-bottom: 6px; }
        .exito-sub { font-size: 0.75rem; color: rgba(240,236,228,0.4); }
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
                className={`nav-item ${item.ruta === '/personal/pagos' ? 'activo' : ''}`}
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
              <h2>Pagos</h2>
              <p>Registro y control de pagos</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Métricas */}
            <div className="metrics">
              <div className="metric-card">
                <div className="metric-label">Total recaudado</div>
                <div className="metric-value" style={{ color: '#d4af6a' }}>
                  Bs. {totalAprobado.toLocaleString()}
                </div>
                <div className="metric-sub">Pagos aprobados</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Recaudado hoy</div>
                <div className="metric-value" style={{ color: '#52c97a' }}>
                  Bs. {totalHoy.toLocaleString()}
                </div>
                <div className="metric-sub">Pagos de hoy</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Con saldo</div>
                <div className="metric-value" style={{ color: '#e05252' }}>
                  {reservasSaldo.length}
                </div>
                <div className="metric-sub">Reservas pendientes</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Total registros</div>
                <div className="metric-value" style={{ color: '#6ab8d4' }}>
                  {pagos.length}
                </div>
                <div className="metric-sub">Pagos en sistema</div>
              </div>
            </div>

            <div className="layout">
              {/* Tabla */}
              <div className="panel">
                <div className="panel-header">
                  <span className="panel-title">Historial de pagos</span>
                  <div className="toolbar">
                    <div className="search-box">
                      <span className="search-icon">🔍</span>
                      <input type="text" placeholder="Buscar..."
                        value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
                    </div>
                    <div className="filter-tabs">
                      {['todos', 'aprobado', 'pendiente', 'anulado'].map((f) => (
                        <button key={f}
                          className={`filter-tab ${filtroEstado === f ? 'active' : ''}`}
                          onClick={() => setFiltroEstado(f)}>
                          {f === 'todos' ? 'Todos' : f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                      ))}
                    </div>
                    <button className="btn-nuevo" onClick={() => setModalNuevo(true)}>
                      + Registrar pago
                    </button>
                  </div>
                </div>
                {cargando ? (
                  <div style={{ padding: 20 }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
                    ))}
                  </div>
                ) : pagosFiltrados.length === 0 ? (
                  <div className="empty-state">
                    {busqueda || filtroEstado !== 'todos' ? 'No se encontraron pagos' : 'No hay pagos registrados'}
                  </div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Reserva</th>
                        <th>Cliente</th>
                        <th>Monto</th>
                        <th>Método</th>
                        <th>Tipo</th>
                        <th>Estado</th>
                        <th>Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagosFiltrados.map((p) => {
                        const ec = estadoConfig[p.estado] ?? estadoConfig.pendiente
                        return (
                          <tr key={p.id} onClick={() => setPagoSeleccionado(p)}>
                            <td className="td-reserva">
                              {p.reservas?.codigo_reserva ?? '—'}
                            </td>
                            <td>{p.reservas?.clientes?.usuarios?.nombre_completo ?? '—'}</td>
                            <td className="td-monto">Bs. {Number(p.monto).toLocaleString()}</td>
                            <td>{p.metodos_pago?.nombre ?? '—'}</td>
                            <td>{tipoLabel[p.tipo_pago] ?? p.tipo_pago}</td>
                            <td>
                              <span className="estado-pill"
                                style={{ background: ec.bg, color: ec.text }}>
                                {p.estado}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.7rem', color: 'rgba(240,236,228,0.4)' }}>
                              {p.fecha_pago
                                ? new Date(p.fecha_pago).toLocaleDateString('es-BO')
                                : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Reservas con saldo */}
              <div className="panel">
                <div className="panel-header">
                  <span className="panel-title">Con saldo</span>
                  <span className="panel-badge">{reservasSaldo.length}</span>
                </div>
                <div className="panel-body">
                  {cargando ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="skeleton" style={{ height: 70, marginBottom: 10, borderRadius: 8 }} />
                    ))
                  ) : reservasSaldo.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'rgba(240,236,228,0.2)', fontSize: '0.78rem', padding: '24px 0' }}>
                      Sin saldos pendientes
                    </div>
                  ) : (
                    reservasSaldo.map((r) => (
                      <div key={r.id} className="saldo-item"
                        onClick={() => { setFormReserva(r.id); setModalNuevo(true) }}>
                        <div className="saldo-codigo">{r.codigo_reserva}</div>
                        <div className="saldo-cliente">
                          {r.clientes?.usuarios?.nombre_completo}
                        </div>
                        <div className="saldo-total">
                          Total: Bs. {Number(r.total_estimado).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL DETALLE */}
      {pagoSeleccionado && (
        <div className="modal-overlay" onClick={() => setPagoSeleccionado(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-titulo">Detalle de pago</div>
              <button className="modal-close" onClick={() => setPagoSeleccionado(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detalle-grid">
                <div className="detalle-field">
                  <label>Reserva</label>
                  <span style={{ color: '#d4af6a' }}>
                    {pagoSeleccionado.reservas?.codigo_reserva}
                  </span>
                </div>
                <div className="detalle-field">
                  <label>Cliente</label>
                  <span>{pagoSeleccionado.reservas?.clientes?.usuarios?.nombre_completo}</span>
                </div>
                <div className="detalle-field">
                  <label>Monto</label>
                  <span style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.2rem', color: '#d4af6a' }}>
                    Bs. {Number(pagoSeleccionado.monto).toLocaleString()}
                  </span>
                </div>
                <div className="detalle-field">
                  <label>Estado</label>
                  <span style={{ color: estadoConfig[pagoSeleccionado.estado]?.text }}>
                    {pagoSeleccionado.estado}
                  </span>
                </div>
                <div className="detalle-field">
                  <label>Método</label>
                  <span>{pagoSeleccionado.metodos_pago?.nombre}</span>
                </div>
                <div className="detalle-field">
                  <label>Tipo</label>
                  <span>{tipoLabel[pagoSeleccionado.tipo_pago] ?? pagoSeleccionado.tipo_pago}</span>
                </div>
                {pagoSeleccionado.referencia && (
                  <div className="detalle-field full">
                    <label>Referencia</label>
                    <span style={{ color: 'rgba(240,236,228,0.6)' }}>{pagoSeleccionado.referencia}</span>
                  </div>
                )}
                <div className="detalle-field full">
                  <label>Fecha</label>
                  <span style={{ color: 'rgba(240,236,228,0.6)' }}>
                    {pagoSeleccionado.fecha_pago
                      ? new Date(pagoSeleccionado.fecha_pago).toLocaleString('es-BO')
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVO PAGO */}
      {modalNuevo && (
        <div className="modal-overlay"
          onClick={() => !procesando && !exito && setModalNuevo(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-titulo">Registrar pago</div>
              {!procesando && !exito && (
                <button className="modal-close" onClick={() => setModalNuevo(false)}>✕</button>
              )}
            </div>
            <div className="modal-body">
              {exito ? (
                <div className="exito-card">
                  <div className="exito-icon">✓</div>
                  <div className="exito-titulo">Pago registrado</div>
                  <div className="exito-sub">El pago fue registrado correctamente</div>
                </div>
              ) : (
                <>
                  {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}
                  <div className="form-group">
                    <label>Reserva</label>
                    <select className="form-select" value={formReserva}
                      onChange={(e) => setFormReserva(e.target.value)}>
                      <option value="">Seleccionar reserva...</option>
                      {reservasSaldo.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.codigo_reserva} — {r.clientes?.usuarios?.nombre_completo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Monto (Bs.)</label>
                      <input type="number" className="form-input" placeholder="0.00"
                        value={formMonto} min={0}
                        onChange={(e) => setFormMonto(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Tipo de pago</label>
                      <select className="form-select" value={formTipo}
                        onChange={(e) => setFormTipo(e.target.value)}>
                        <option value="anticipo">Anticipo</option>
                        <option value="saldo">Saldo</option>
                        <option value="pago_total">Pago total</option>
                        <option value="cargo_extra">Cargo extra</option>
                        <option value="reembolso">Reembolso</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Método de pago</label>
                    <select className="form-select" value={formMetodo}
                      onChange={(e) => setFormMetodo(e.target.value)}>
                      {metodos.map((m) => (
                        <option key={m.id} value={m.id}>{m.nombre}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Referencia (opcional)</label>
                    <input type="text" className="form-input"
                      placeholder="Número de transacción, código QR..."
                      value={formReferencia}
                      onChange={(e) => setFormReferencia(e.target.value)} />
                  </div>
                  <button className="btn-primary"
                    disabled={!formReserva || !formMonto || !formMetodo || procesando}
                    onClick={handleRegistrarPago}>
                    {procesando
                      ? <span className="loading-text">Registrando pago...</span>
                      : 'Registrar pago'
                    }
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

export default Pagos