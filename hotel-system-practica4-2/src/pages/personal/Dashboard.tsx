import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getResumenAdmin, getReservas, getHabitaciones } from '../../services/api'

type DatosResumen = {
  reservasHoy: number
  llegadasHoy: number
  salidasHoy: number
  habitacionesDisponibles: number
  habitacionesOcupadas: number
  habitacionesSucias: number
  habitacionesMantenimiento: number
  pagosPendientes: number
  incidenciasAbiertas: number
}

const Dashboard = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [datos, setDatos] = useState<DatosResumen>({
    reservasHoy: 0, llegadasHoy: 0, salidasHoy: 0,
    habitacionesDisponibles: 0, habitacionesOcupadas: 0,
    habitacionesSucias: 0, habitacionesMantenimiento: 0,
    pagosPendientes: 0, incidenciasAbiertas: 0,
  })
  const [llegadas, setLlegadas] = useState<any[]>([])
  const [habitaciones, setHabitaciones] = useState<any[]>([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      const [resumen, reservasData, habitacionesData] = await Promise.all([
        getResumenAdmin(),
        getReservas(),
        getHabitaciones(),
      ])

      if (resumen) {
        setDatos({
          reservasHoy: Number(resumen.total_reservas) || 0,
          llegadasHoy: Number(resumen.reservas_confirmadas) || 0,
          salidasHoy: Number(resumen.reservas_en_estadia) || 0,
          habitacionesDisponibles: Number(resumen.habitaciones_disponibles) || 0,
          habitacionesOcupadas: Number(resumen.habitaciones_ocupadas) || 0,
          habitacionesSucias: Number(resumen.habitaciones_limpieza) || 0,
          habitacionesMantenimiento: 0,
          pagosPendientes: 0,
          incidenciasAbiertas: Number(resumen.incidencias_abiertas) || 0,
        })
      }

      const hoy = new Date().toISOString().split('T')[0]
      setLlegadas(
        reservasData
          .filter((r: any) => r.fecha_entrada === hoy)
          .slice(0, 5)
          .map((r: any) => ({
            codigo: r.codigo_reserva,
            cliente: r.cliente_nombre,
            habitacion: '—',
            entrada: r.fecha_entrada,
            estado: r.estado,
          }))
      )

      setHabitaciones(
        habitacionesData.slice(0, 6).map((h: any) => ({
          numero: h.numero,
          tipo: h.tipos_habitacion?.nombre ?? '—',
          piso: h.piso,
          estado: h.estado,
        }))
      )
    } catch (err) {
      console.error('Error cargando dashboard:', err)
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const coloresEstado: Record<string, { bg: string; text: string; dot: string }> = {
    disponible:    { bg: 'rgba(82,201,122,0.1)',  text: '#52c97a', dot: '#52c97a' },
    ocupada:       { bg: 'rgba(212,175,106,0.1)', text: '#d4af6a', dot: '#d4af6a' },
    reservada:     { bg: 'rgba(106,184,212,0.1)', text: '#6ab8d4', dot: '#6ab8d4' },
    limpieza:      { bg: 'rgba(160,106,212,0.1)', text: '#a06ad4', dot: '#a06ad4' },
    mantenimiento: { bg: 'rgba(212,122,106,0.1)', text: '#d47a6a', dot: '#d47a6a' },
    bloqueada:     { bg: 'rgba(150,150,150,0.1)', text: '#999',    dot: '#999'    },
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
        .dash-root { display: flex; min-height: 100vh; background: #0c0c0e; font-family: 'Montserrat', sans-serif; color: #f0ece4; }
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
        .topbar-right { display: flex; align-items: center; gap: 12px; }
        .topbar-date { font-size: 0.72rem; color: rgba(240,236,228,0.4); letter-spacing: 0.06em; }
        .notif-btn { width: 36px; height: 36px; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative; transition: background 0.2s; }
        .notif-btn:hover { background: rgba(212,175,106,0.1); }
        .notif-badge { position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; background: #d4af6a; border-radius: 50%; border: 1.5px solid #0f0f12; }
        .content { padding: 28px; flex: 1; opacity: ${visible ? '1' : '0'}; transform: translateY(${visible ? '0' : '16px'}); transition: all 0.7s cubic-bezier(0.16,1,0.3,1) 0.2s; }
        .metrics-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; margin-bottom: 28px; }
        .metric-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; padding: 20px 18px; transition: border-color 0.3s, transform 0.2s; cursor: default; }
        .metric-card:hover { border-color: rgba(212,175,106,0.3); transform: translateY(-2px); }
        .metric-label { font-size: 0.65rem; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); margin-bottom: 10px; }
        .metric-value { font-family: 'Cormorant Garamond', serif; font-size: 2.4rem; font-weight: 300; color: #f0ece4; line-height: 1; margin-bottom: 6px; }
        .metric-sub { font-size: 0.68rem; color: rgba(240,236,228,0.3); }
        .metric-card.gold .metric-value { color: #d4af6a; }
        .metric-card.green .metric-value { color: #52c97a; }
        .metric-card.red .metric-value { color: #e05252; }
        .metric-card.blue .metric-value { color: #6ab8d4; }
        .metric-card.purple .metric-value { color: #a06ad4; }
        .bottom-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
        @media (max-width: 1200px) { .bottom-grid { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 768px) { .bottom-grid { grid-template-columns: 1fr; } }
        .panel { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .panel.wide { grid-column: span 2; }
        @media (max-width: 1200px) { .panel.wide { grid-column: span 1; } }
        .panel-header { padding: 18px 20px 14px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .panel-title { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .panel-badge { font-size: 0.65rem; background: rgba(212,175,106,0.12); color: #d4af6a; padding: 3px 10px; border-radius: 20px; letter-spacing: 0.06em; }
        .panel-body { padding: 16px 20px; }
        .llegadas-table { width: 100%; border-collapse: collapse; }
        .llegadas-table th { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.25); text-align: left; padding: 0 0 10px; border-bottom: 1px solid rgba(212,175,106,0.07); }
        .llegadas-table td { font-size: 0.75rem; color: rgba(240,236,228,0.7); padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.03); }
        .llegadas-table tr:last-child td { border-bottom: none; }
        .codigo-cell { font-family: 'Cormorant Garamond', serif; font-size: 0.85rem; color: #d4af6a; }
        .estado-badge { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 20px; }
        .estado-confirmada { background: rgba(82,201,122,0.1); color: #52c97a; }
        .estado-pendiente { background: rgba(212,175,106,0.1); color: #d4af6a; }
        .actividad-list { display: flex; flex-direction: column; gap: 12px; }
        .actividad-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: rgba(255,255,255,0.02); border-radius: 8px; border: 1px solid rgba(255,255,255,0.03); }
        .actividad-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .actividad-texto { flex: 1; font-size: 0.75rem; color: rgba(240,236,228,0.7); }
        .actividad-tiempo { font-size: 0.65rem; color: rgba(240,236,228,0.25); white-space: nowrap; }
        .hab-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .hab-card { padding: 12px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05); text-align: center; transition: transform 0.2s; cursor: default; }
        .hab-card:hover { transform: translateY(-2px); }
        .hab-numero { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 300; margin-bottom: 4px; }
        .hab-tipo { font-size: 0.6rem; color: rgba(240,236,228,0.3); letter-spacing: 0.08em; margin-bottom: 6px; }
        .hab-estado { font-size: 0.58rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 2px 8px; border-radius: 20px; display: inline-block; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
      `}</style>

      <div className="dash-root">
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="sidebar-logo-icon">G</div>
            <span className="sidebar-logo-text">Grand Hôtel</span>
          </div>
          <nav className="sidebar-nav">
            <div className="nav-section-label">Principal</div>
            {menuItems.slice(0, 1).map((item) => (
              <div key={item.label}
                className={`nav-item ${item.ruta === '/personal/dashboard' ? 'activo' : ''}`}
                onClick={() => navigate(item.ruta)}>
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
              <h2>Panel Operativo</h2>
              <p>Resumen general del día</p>
            </div>
            <div className="topbar-right">
              <span className="topbar-date">
                {new Date().toLocaleDateString('es-BO', {
                  weekday: 'long', day: 'numeric', month: 'long'
                })}
              </span>
              <div className="notif-btn">
                <span style={{ fontSize: '0.9rem' }}>🔔</span>
                <div className="notif-badge" />
              </div>
            </div>
          </div>

          <div className="content">
            {/* Métricas */}
            <div className="metrics-grid">
              {cargando ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="metric-card">
                    <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: 12 }} />
                    <div className="skeleton" style={{ height: 40, width: '40%', marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 10, width: '50%' }} />
                  </div>
                ))
              ) : (
                <>
                  <div className="metric-card gold">
                    <div className="metric-label">Total reservas</div>
                    <div className="metric-value">{datos.reservasHoy}</div>
                    <div className="metric-sub">En el sistema</div>
                  </div>
                  <div className="metric-card green">
                    <div className="metric-label">Confirmadas</div>
                    <div className="metric-value">{datos.llegadasHoy}</div>
                    <div className="metric-sub">Listas para check-in</div>
                  </div>
                  <div className="metric-card blue">
                    <div className="metric-label">En estadía</div>
                    <div className="metric-value">{datos.salidasHoy}</div>
                    <div className="metric-sub">Huéspedes activos</div>
                  </div>
                  <div className="metric-card green">
                    <div className="metric-label">Disponibles</div>
                    <div className="metric-value">{datos.habitacionesDisponibles}</div>
                    <div className="metric-sub">Habitaciones libres</div>
                  </div>
                  <div className="metric-card gold">
                    <div className="metric-label">Ocupadas</div>
                    <div className="metric-value">{datos.habitacionesOcupadas}</div>
                    <div className="metric-sub">Con huésped activo</div>
                  </div>
                  <div className="metric-card purple">
                    <div className="metric-label">Limpieza</div>
                    <div className="metric-value">{datos.habitacionesSucias}</div>
                    <div className="metric-sub">Pendientes</div>
                  </div>
                  <div className="metric-card red">
                    <div className="metric-label">Incidencias</div>
                    <div className="metric-value">{datos.incidenciasAbiertas}</div>
                    <div className="metric-sub">Abiertas</div>
                  </div>
                  <div className="metric-card blue">
                    <div className="metric-label">Acciones rápidas</div>
                    <div className="metric-value" style={{ fontSize: '1rem', marginTop: 8 }}>
                      <button
                        onClick={() => navigate('/personal/checkin')}
                        style={{ background: 'rgba(82,201,122,0.1)', border: '1px solid rgba(82,201,122,0.25)', borderRadius: 6, padding: '6px 10px', color: '#52c97a', fontSize: '0.65rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'Montserrat,sans-serif', letterSpacing: '0.08em', display: 'block', width: '100%', marginBottom: 6 }}>
                        Check-in
                      </button>
                      <button
                        onClick={() => navigate('/personal/checkout')}
                        style={{ background: 'rgba(106,184,212,0.1)', border: '1px solid rgba(106,184,212,0.25)', borderRadius: 6, padding: '6px 10px', color: '#6ab8d4', fontSize: '0.65rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'Montserrat,sans-serif', letterSpacing: '0.08em', display: 'block', width: '100%' }}>
                        Check-out
                      </button>
                    </div>
                    <div className="metric-sub" />
                  </div>
                </>
              )}
            </div>

            {/* Grid inferior */}
            <div className="bottom-grid">
              {/* Llegadas */}
              <div className="panel wide">
                <div className="panel-header">
                  <span className="panel-title">Reservas recientes</span>
                  <span className="panel-badge">{llegadas.length} hoy</span>
                </div>
                <div className="panel-body">
                  {cargando ? (
                    <div className="skeleton" style={{ height: 120, borderRadius: 8 }} />
                  ) : llegadas.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'rgba(240,236,228,0.2)', fontSize: '0.8rem', padding: '32px 0' }}>
                      No hay llegadas programadas para hoy
                    </div>
                  ) : (
                    <table className="llegadas-table">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Cliente</th>
                          <th>Entrada</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {llegadas.map((r, i) => (
                          <tr key={i}>
                            <td className="codigo-cell">{r.codigo}</td>
                            <td>{r.cliente}</td>
                            <td>{r.entrada}</td>
                            <td>
                              <span className={`estado-badge estado-${r.estado}`}>
                                {r.estado}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Acciones rápidas panel */}
              <div className="panel">
                <div className="panel-header">
                  <span className="panel-title">Acciones rápidas</span>
                </div>
                <div className="panel-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { label: 'Nueva reserva',      color: '#d4af6a', ruta: '/personal/reservas'     },
                      { label: 'Registrar check-in',  color: '#52c97a', ruta: '/personal/checkin'      },
                      { label: 'Registrar check-out', color: '#6ab8d4', ruta: '/personal/checkout'     },
                      { label: 'Ver housekeeping',    color: '#a06ad4', ruta: '/personal/housekeeping' },
                      { label: 'Registrar pago',      color: '#d47a6a', ruta: '/personal/pagos'        },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        onClick={() => navigate(btn.ruta)}
                        style={{
                          background: `${btn.color}12`, border: `1px solid ${btn.color}30`,
                          borderRadius: 8, padding: '11px 16px', color: btn.color,
                          fontSize: '0.75rem', fontWeight: 500, fontFamily: 'Montserrat, sans-serif',
                          letterSpacing: '0.06em', cursor: 'pointer', textAlign: 'left',
                          transition: 'background 0.2s, transform 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = `${btn.color}20`
                          e.currentTarget.style.transform = 'translateX(4px)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = `${btn.color}12`
                          e.currentTarget.style.transform = 'translateX(0)'
                        }}
                      >
                        → {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Estado habitaciones */}
              <div className="panel wide">
                <div className="panel-header">
                  <span className="panel-title">Estado de habitaciones</span>
                  <span className="panel-badge">{habitaciones.length} habitaciones</span>
                </div>
                <div className="panel-body">
                  {cargando ? (
                    <div className="skeleton" style={{ height: 120, borderRadius: 8 }} />
                  ) : (
                    <div className="hab-grid">
                      {habitaciones.map((h) => {
                        const c = coloresEstado[h.estado] ?? coloresEstado.disponible
                        return (
                          <div key={h.numero} className="hab-card"
                            style={{ background: c.bg, borderColor: `${c.dot}22` }}>
                            <div className="hab-numero" style={{ color: c.text }}>{h.numero}</div>
                            <div className="hab-tipo">{h.tipo} · P{h.piso}</div>
                            <span className="hab-estado"
                              style={{ background: `${c.dot}18`, color: c.text }}>
                              {h.estado}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  )
}

export default Dashboard