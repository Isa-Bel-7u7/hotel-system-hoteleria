import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getReportesResumen } from '../../services/api'

type DatosReporte = {
  reservas: any[]
  pagos: any[]
  habitaciones: any[]
  incidencias: any[]
}

const Reportes = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [periodoActivo, setPeriodoActivo] = useState('mes')
  const [reporteActivo, setReporteActivo] = useState('general')
  const [datos, setDatos] = useState<DatosReporte>({ reservas: [], pagos: [], habitaciones: [], incidencias: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      setCargando(true)
      const data = await getReportesResumen()
      setDatos(data)
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar los datos de reportes.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  // ── Cálculos derivados ──────────────────────────
  const pagosAprobados = datos.pagos.filter((p) => p.estado === 'aprobado')
  const totalIngresos = pagosAprobados.reduce((s, p) => s + Number(p.monto), 0)

  const totalReservas = datos.reservas.length

  const reservasPorEstado = [
    { estado: 'Confirmadas',  cantidad: datos.reservas.filter((r) => r.estado === 'confirmada').length,  color: '#52c97a' },
    { estado: 'En estadía',   cantidad: datos.reservas.filter((r) => r.estado === 'en_estadia').length,   color: '#6ab8d4' },
    { estado: 'Finalizadas',  cantidad: datos.reservas.filter((r) => r.estado === 'finalizada').length,   color: '#9696a0' },
    { estado: 'Canceladas',   cantidad: datos.reservas.filter((r) => r.estado === 'cancelada').length,    color: '#e05252' },
    { estado: 'Pendientes',   cantidad: datos.reservas.filter((r) => r.estado === 'pendiente').length,    color: '#d4af6a' },
  ].filter((r) => r.cantidad > 0)

  const pagosPorMetodo = (() => {
    const mapa: Record<string, { monto: number; cantidad: number }> = {}
    pagosAprobados.forEach((p) => {
      const nombre = p.metodos_pago?.nombre ?? 'Otro'
      if (!mapa[nombre]) mapa[nombre] = { monto: 0, cantidad: 0 }
      mapa[nombre].monto += Number(p.monto)
      mapa[nombre].cantidad += 1
    })
    return Object.entries(mapa)
      .map(([metodo, v]) => ({ metodo, ...v }))
      .sort((a, b) => b.monto - a.monto)
  })()

  const habitacionesPorEstado = [
    { estado: 'Disponibles',    cantidad: datos.habitaciones.filter((h) => h.estado === 'disponible').length,    color: '#52c97a' },
    { estado: 'Ocupadas',       cantidad: datos.habitaciones.filter((h) => h.estado === 'ocupada').length,       color: '#d4af6a' },
    { estado: 'Reservadas',     cantidad: datos.habitaciones.filter((h) => h.estado === 'reservada').length,     color: '#6ab8d4' },
    { estado: 'Limpieza',       cantidad: datos.habitaciones.filter((h) => h.estado === 'limpieza').length,      color: '#a06ad4' },
    { estado: 'Mantenimiento',  cantidad: datos.habitaciones.filter((h) => h.estado === 'mantenimiento').length, color: '#d47a6a' },
  ].filter((h) => h.cantidad > 0)

  const incidenciasPorTipo = (() => {
    const mapa: Record<string, number> = {}
    datos.incidencias.forEach((i) => {
      mapa[i.tipo] = (mapa[i.tipo] ?? 0) + 1
    })
    return Object.entries(mapa)
      .map(([tipo, cantidad]) => ({ tipo, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad)
  })()

  const tasaCancelacion = totalReservas > 0
    ? Math.round((datos.reservas.filter((r) => r.estado === 'cancelada').length / totalReservas) * 100)
    : 0

  const totalHabitaciones = datos.habitaciones.length
  const ocupadas = datos.habitaciones.filter((h) => h.estado === 'ocupada').length
  const tasaOcupacion = totalHabitaciones > 0 ? Math.round((ocupadas / totalHabitaciones) * 100) : 0

  // Ingresos por mes (últimos 6 meses)
  const ingresosPorMes = (() => {
    const meses: Record<string, number> = {}
    const ahora = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      meses[key] = 0
    }
    pagosAprobados.forEach((p) => {
      if (!p.fecha_pago) return
      const key = p.fecha_pago.slice(0, 7)
      if (key in meses) meses[key] += Number(p.monto)
    })
    return Object.entries(meses).map(([mes, monto]) => ({
      label: new Date(mes + '-01').toLocaleDateString('es-BO', { month: 'short' }),
      monto,
    }))
  })()

  const maxIngreso = Math.max(...ingresosPorMes.map((m) => m.monto), 1)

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
        .tabs-bar { display: flex; gap: 8px; margin-bottom: 28px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
        .tabs-left { display: flex; gap: 6px; flex-wrap: wrap; }
        .tab-btn { padding: 9px 18px; border-radius: 8px; font-size: 0.72rem; font-weight: 500; letter-spacing: 0.08em; cursor: pointer; border: 1px solid rgba(212,175,106,0.15); background: transparent; color: rgba(240,236,228,0.45); transition: all 0.2s; font-family: 'Montserrat', sans-serif; }
        .tab-btn:hover { border-color: rgba(212,175,106,0.3); color: #f0ece4; }
        .tab-btn.activo { background: rgba(212,175,106,0.12); border-color: rgba(212,175,106,0.35); color: #d4af6a; }
        .periodo-tabs { display: flex; gap: 4px; background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,106,0.1); border-radius: 8px; padding: 3px; }
        .periodo-tab { padding: 6px 14px; border-radius: 6px; font-size: 0.68rem; font-weight: 500; cursor: pointer; transition: all 0.2s; color: rgba(240,236,228,0.4); font-family: 'Montserrat', sans-serif; border: none; background: transparent; }
        .periodo-tab.activo { background: rgba(212,175,106,0.15); color: #d4af6a; }
        .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; margin-bottom: 28px; }
        .kpi-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; padding: 20px; }
        .kpi-label { font-size: 0.62rem; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); margin-bottom: 8px; }
        .kpi-valor { font-family: 'Cormorant Garamond', serif; font-size: 2.2rem; font-weight: 300; line-height: 1; margin-bottom: 6px; }
        .kpi-sub { font-size: 0.68rem; color: rgba(240,236,228,0.3); }
        .kpi-sub.positivo { color: #52c97a; }
        .kpi-sub.negativo { color: #e05252; }
        .reportes-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        @media (max-width: 1100px) { .reportes-grid { grid-template-columns: 1fr; } }
        .reporte-wide { grid-column: 1 / -1; }
        @media (max-width: 1100px) { .reporte-wide { grid-column: 1; } }
        .panel { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .panel-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .panel-title { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .panel-badge { font-size: 0.65rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; }
        .panel-body { padding: 20px; }
        .chart-bar-group { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
        .chart-bars-container { display: flex; align-items: flex-end; gap: 6px; height: 140px; padding-bottom: 24px; position: relative; }
        .chart-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end; }
        .bar { border-radius: 4px 4px 0 0; transition: opacity 0.2s; position: relative; width: 28px; }
        .bar:hover { opacity: 0.8; }
        .bar-val { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 0.55rem; color: rgba(240,236,228,0.5); white-space: nowrap; }
        .bar-label { font-size: 0.62rem; color: rgba(240,236,228,0.35); margin-top: 6px; }
        .chart-legend { display: flex; gap: 16px; justify-content: center; margin-top: 8px; }
        .legend-item { display: flex; align-items: center; gap: 6px; font-size: 0.65rem; color: rgba(240,236,228,0.4); }
        .legend-dot { width: 8px; height: 8px; border-radius: 50%; }
        .estados-lista { display: flex; flex-direction: column; gap: 10px; }
        .estado-row { display: flex; align-items: center; gap: 12px; }
        .estado-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .estado-nombre { font-size: 0.75rem; color: rgba(240,236,228,0.65); flex: 1; }
        .estado-barra-bg { flex: 2; height: 5px; background: rgba(255,255,255,0.05); border-radius: 3px; overflow: hidden; }
        .estado-barra-fill { height: 100%; border-radius: 3px; transition: width 0.8s cubic-bezier(0.16,1,0.3,1); }
        .estado-cantidad { font-family: 'Cormorant Garamond', serif; font-size: 1rem; color: #f0ece4; min-width: 28px; text-align: right; }
        .metodos-lista { display: flex; flex-direction: column; gap: 12px; }
        .metodo-row { display: flex; align-items: center; gap: 12px; }
        .metodo-nombre { font-size: 0.72rem; color: rgba(240,236,228,0.6); min-width: 130px; }
        .metodo-barra-bg { flex: 1; height: 6px; background: rgba(255,255,255,0.05); border-radius: 3px; overflow: hidden; }
        .metodo-barra-fill { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #c9a84c, #d4af6a); }
        .metodo-monto { font-family: 'Cormorant Garamond', serif; font-size: 0.9rem; color: #d4af6a; min-width: 80px; text-align: right; }
        .metodo-cantidad { font-size: 0.65rem; color: rgba(240,236,228,0.25); min-width: 50px; text-align: right; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .empty-chart { padding: 32px; text-align: center; color: rgba(240,236,228,0.2); font-size: 0.8rem; }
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
              <div key={item.label} className="nav-item" onClick={() => navigate(item.ruta)}>
                <span className="nav-icon">{item.icono}</span>
                <span className="nav-label">{item.label}</span>
              </div>
            ))}
            <div className="nav-section-label" style={{ marginTop: 12 }}>Administración</div>
            {menuItems.slice(8).map((item) => (
              <div key={item.label}
                className={`nav-item ${item.ruta === '/personal/reportes' ? 'activo' : ''}`}
                onClick={() => navigate(item.ruta)}>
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
              <h2>Reportes</h2>
              <p>Análisis operativo y financiero</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Tabs */}
            <div className="tabs-bar">
              <div className="tabs-left">
                {[
                  { key: 'general',      label: 'General'      },
                  { key: 'reservas',     label: 'Reservas'     },
                  { key: 'financiero',   label: 'Financiero'   },
                  { key: 'habitaciones', label: 'Habitaciones' },
                ].map((t) => (
                  <button key={t.key}
                    className={`tab-btn ${reporteActivo === t.key ? 'activo' : ''}`}
                    onClick={() => setReporteActivo(t.key)}>
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="periodo-tabs">
                {['semana', 'mes', 'trimestre', 'año'].map((p) => (
                  <button key={p}
                    className={`periodo-tab ${periodoActivo === p ? 'activo' : ''}`}
                    onClick={() => setPeriodoActivo(p)}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* KPIs */}
            {cargando ? (
              <div className="kpi-grid">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 100 }} />
                ))}
              </div>
            ) : (
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Total ingresos</div>
                  <div className="kpi-valor" style={{ color: '#d4af6a' }}>
                    Bs. {totalIngresos.toLocaleString()}
                  </div>
                  <div className="kpi-sub">Pagos aprobados</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Total reservas</div>
                  <div className="kpi-valor" style={{ color: '#6ab8d4' }}>
                    {totalReservas}
                  </div>
                  <div className="kpi-sub">En el sistema</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Ocupación actual</div>
                  <div className="kpi-valor" style={{ color: '#52c97a' }}>
                    {tasaOcupacion}%
                  </div>
                  <div className="kpi-sub">{ocupadas} de {totalHabitaciones} habitaciones</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Tasa cancelación</div>
                  <div className="kpi-valor" style={{ color: '#e05252' }}>
                    {tasaCancelacion}%
                  </div>
                  <div className="kpi-sub negativo">
                    {datos.reservas.filter((r) => r.estado === 'cancelada').length} canceladas
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Incidencias abiertas</div>
                  <div className="kpi-valor" style={{ color: '#a06ad4' }}>
                    {datos.incidencias.filter((i) => i.estado === 'abierta').length}
                  </div>
                  <div className="kpi-sub">De {datos.incidencias.length} totales</div>
                </div>
              </div>
            )}

            {/* CONTENIDO POR TAB */}
            {!cargando && (
              <>
                {(reporteActivo === 'general' || reporteActivo === 'financiero') && (
                  <div className="reportes-grid" style={{ marginBottom: 20 }}>

                    {/* Gráfico ingresos mensuales */}
                    <div className="panel reporte-wide">
                      <div className="panel-header">
                        <span className="panel-title">Ingresos mensuales</span>
                        <span className="panel-badge">Últimos 6 meses</span>
                      </div>
                      <div className="panel-body">
                        {ingresosPorMes.every((m) => m.monto === 0) ? (
                          <div className="empty-chart">Sin ingresos registrados en este período</div>
                        ) : (
                          <>
                            <div className="chart-bars-container">
                              {ingresosPorMes.map((m) => (
                                <div key={m.label} className="chart-bar-wrap">
                                  <div className="bar"
                                    style={{
                                      height: `${Math.max(4, (m.monto / maxIngreso) * 120)}px`,
                                      background: 'linear-gradient(180deg, #d4af6a, #b4900a)',
                                    }}>
                                    {m.monto > 0 && (
                                      <span className="bar-val">
                                        {m.monto >= 1000 ? `${(m.monto / 1000).toFixed(1)}k` : m.monto}
                                      </span>
                                    )}
                                  </div>
                                  <span className="bar-label">{m.label}</span>
                                </div>
                              ))}
                            </div>
                            <div className="chart-legend">
                              <div className="legend-item">
                                <div className="legend-dot" style={{ background: '#d4af6a' }} />
                                Ingresos (Bs.)
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Pagos por método */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Ingresos por método de pago</span>
                        <span className="panel-badge">Bs. {totalIngresos.toLocaleString()}</span>
                      </div>
                      <div className="panel-body">
                        {pagosPorMetodo.length === 0 ? (
                          <div className="empty-chart">Sin pagos registrados</div>
                        ) : (
                          <div className="metodos-lista">
                            {pagosPorMetodo.map((p) => {
                              const maxMonto = Math.max(...pagosPorMetodo.map((x) => x.monto), 1)
                              return (
                                <div key={p.metodo} className="metodo-row">
                                  <div className="metodo-nombre">{p.metodo}</div>
                                  <div className="metodo-barra-bg">
                                    <div className="metodo-barra-fill"
                                      style={{ width: `${(p.monto / maxMonto) * 100}%` }} />
                                  </div>
                                  <div className="metodo-monto">Bs. {p.monto.toLocaleString()}</div>
                                  <div className="metodo-cantidad">{p.cantidad} pagos</div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Incidencias por tipo */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Incidencias por tipo</span>
                        <span className="panel-badge">{datos.incidencias.length} total</span>
                      </div>
                      <div className="panel-body">
                        {incidenciasPorTipo.length === 0 ? (
                          <div className="empty-chart">Sin incidencias registradas</div>
                        ) : (
                          <div className="estados-lista">
                            {incidenciasPorTipo.map((i) => (
                              <div key={i.tipo} className="estado-row">
                                <div className="estado-dot" style={{ background: '#a06ad4' }} />
                                <div className="estado-nombre" style={{ textTransform: 'capitalize' }}>
                                  {i.tipo}
                                </div>
                                <div className="estado-barra-bg">
                                  <div className="estado-barra-fill"
                                    style={{ width: `${(i.cantidad / datos.incidencias.length) * 100}%`, background: '#a06ad4' }} />
                                </div>
                                <div className="estado-cantidad">{i.cantidad}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {(reporteActivo === 'general' || reporteActivo === 'reservas') && (
                  <div className="reportes-grid">
                    {/* Reservas por estado */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Reservas por estado</span>
                        <span className="panel-badge">{totalReservas} total</span>
                      </div>
                      <div className="panel-body">
                        {reservasPorEstado.length === 0 ? (
                          <div className="empty-chart">Sin reservas registradas</div>
                        ) : (
                          <div className="estados-lista">
                            {reservasPorEstado.map((r) => (
                              <div key={r.estado} className="estado-row">
                                <div className="estado-dot" style={{ background: r.color }} />
                                <div className="estado-nombre">{r.estado}</div>
                                <div className="estado-barra-bg">
                                  <div className="estado-barra-fill"
                                    style={{ width: `${(r.cantidad / totalReservas) * 100}%`, background: r.color }} />
                                </div>
                                <div className="estado-cantidad">{r.cantidad}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Habitaciones por estado */}
                    <div className="panel">
                      <div className="panel-header">
                        <span className="panel-title">Estado de habitaciones</span>
                        <span className="panel-badge">{totalHabitaciones} habitaciones</span>
                      </div>
                      <div className="panel-body">
                        {habitacionesPorEstado.length === 0 ? (
                          <div className="empty-chart">Sin datos de habitaciones</div>
                        ) : (
                          <div className="estados-lista">
                            {habitacionesPorEstado.map((h) => (
                              <div key={h.estado} className="estado-row">
                                <div className="estado-dot" style={{ background: h.color }} />
                                <div className="estado-nombre">{h.estado}</div>
                                <div className="estado-barra-bg">
                                  <div className="estado-barra-fill"
                                    style={{ width: `${(h.cantidad / totalHabitaciones) * 100}%`, background: h.color }} />
                                </div>
                                <div className="estado-cantidad">{h.cantidad}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {cargando && (
              <div className="reportes-grid">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className={`skeleton ${i === 0 ? 'reporte-wide' : ''}`}
                    style={{ height: 240 }} />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  )
}

export default Reportes