import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getTareasHousekeeping, actualizarHousekeeping } from '../../services/api'

const estadoConfig: Record<string, { bg: string; text: string; label: string }> = {
  pendiente:   { bg: 'rgba(212,175,106,0.12)', text: '#d4af6a', label: 'Pendiente'  },
  en_proceso:  { bg: 'rgba(106,184,212,0.12)', text: '#6ab8d4', label: 'En proceso' },
  terminado:   { bg: 'rgba(160,106,212,0.12)', text: '#a06ad4', label: 'Terminado'  },
  verificado:  { bg: 'rgba(82,201,122,0.12)',  text: '#52c97a', label: 'Verificado' },
  rechazado:   { bg: 'rgba(224,82,82,0.12)',   text: '#e05252', label: 'Rechazado'  },
}

const prioridadConfig: Record<string, { color: string; label: string }> = {
  baja:    { color: '#9696a0', label: 'Baja'    },
  normal:  { color: '#6ab8d4', label: 'Normal'  },
  alta:    { color: '#d4af6a', label: 'Alta'    },
  urgente: { color: '#e05252', label: 'Urgente' },
}

type Tarea = {
  id: string
  habitacion_numero: string
  tipo_habitacion: string
  piso: number
  estado: string
  prioridad: string
  personal_nombre: string
  fecha_asignacion: string
  fecha_inicio: string | null
  fecha_fin: string | null
  observaciones: string | null
}

const Housekeeping = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [tareas, setTareas] = useState<Tarea[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroPrioridad, setFiltroPrioridad] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionada, setSeleccionada] = useState<Tarea | null>(null)
  const [procesando, setProcesando] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarTareas()
    return () => clearTimeout(t)
  }, [])

  const cargarTareas = async () => {
    try {
      setCargando(true)
      const data = await getTareasHousekeeping()
      setTareas(data as Tarea[])
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las tareas.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const filtradas = tareas.filter((t) => {
    const matchEstado = filtroEstado === 'todos' || t.estado === filtroEstado
    const matchPrioridad = filtroPrioridad === 'todos' || t.prioridad === filtroPrioridad
    const matchBusqueda =
      t.habitacion_numero?.includes(busqueda) ||
      t.tipo_habitacion?.toLowerCase().includes(busqueda.toLowerCase())
    return matchEstado && matchPrioridad && matchBusqueda
  })

  const cambiarEstado = async (id: string, nuevoEstado: string) => {
    try {
      setProcesando(true)
      await actualizarHousekeeping(id, nuevoEstado)
      await cargarTareas()
      if (seleccionada?.id === id) {
        setSeleccionada((prev) => prev ? { ...prev, estado: nuevoEstado } : null)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setProcesando(false)
    }
  }

  const resumen = [
    { key: 'todos',      label: 'Todas',      count: tareas.length, color: '#d4af6a' },
    ...Object.entries(estadoConfig).map(([key, val]) => ({
      key, label: val.label, color: val.text,
      count: tareas.filter((t) => t.estado === key).length,
    })),
  ]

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
        .resumen-bar { display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; }
        .resumen-card { display: flex; align-items: center; gap: 10px; padding: 11px 16px; background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 10px; cursor: pointer; transition: all 0.2s; }
        .resumen-card:hover { border-color: rgba(212,175,106,0.25); transform: translateY(-1px); }
        .resumen-card.activo { border-color: rgba(212,175,106,0.4); background: rgba(212,175,106,0.05); }
        .resumen-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .resumen-count { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #f0ece4; line-height: 1; }
        .resumen-label { font-size: 0.65rem; color: rgba(240,236,228,0.4); letter-spacing: 0.06em; margin-top: 1px; }
        .toolbar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
        .search-box { flex: 1; min-width: 180px; position: relative; }
        .search-box input { width: 100%; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px 10px 38px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); font-size: 0.85rem; }
        .select-filter { background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.78rem; color: rgba(240,236,228,0.6); outline: none; cursor: pointer; }
        .select-filter option { background: #1a1a22; }
        .kanban { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
        .kanban-col { background: #13131a; border: 1px solid rgba(212,175,106,0.08); border-radius: 12px; overflow: hidden; }
        .kanban-col-header { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.04); display: flex; align-items: center; justify-content: space-between; }
        .kanban-col-title { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; display: flex; align-items: center; gap: 8px; }
        .kanban-col-count { font-size: 0.65rem; background: rgba(255,255,255,0.06); padding: 2px 8px; border-radius: 20px; color: rgba(240,236,228,0.4); }
        .kanban-col-body { padding: 12px; display: flex; flex-direction: column; gap: 10px; min-height: 80px; }
        .tarea-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 14px; cursor: pointer; transition: all 0.2s; }
        .tarea-card:hover { border-color: rgba(212,175,106,0.25); background: rgba(212,175,106,0.04); transform: translateY(-1px); }
        .tarea-hab { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: #d4af6a; line-height: 1; margin-bottom: 2px; }
        .tarea-tipo { font-size: 0.65rem; color: rgba(240,236,228,0.4); letter-spacing: 0.06em; margin-bottom: 8px; }
        .tarea-asignado { font-size: 0.68rem; color: rgba(240,236,228,0.5); margin-bottom: 6px; }
        .tarea-prioridad { display: inline-block; font-size: 0.58rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 20px; }
        .tarea-empty { padding: 20px; text-align: center; color: rgba(240,236,228,0.15); font-size: 0.75rem; }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal { background: #13131a; border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .modal::-webkit-scrollbar { width: 3px; }
        .modal::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); }
        .modal-header { padding: 24px 24px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: flex-start; justify-content: space-between; }
        .modal-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); transition: background 0.2s; flex-shrink: 0; }
        .modal-close:hover { background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 24px 24px; }
        .modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px; }
        .modal-field label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 4px; }
        .modal-field span { font-size: 0.82rem; color: #f0ece4; }
        .modal-field.full { grid-column: 1 / -1; }
        .acciones-estado { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid rgba(212,175,106,0.08); padding-top: 16px; }
        .accion-btn { padding: 11px 16px; border-radius: 8px; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; border: 1px solid; transition: all 0.2s; text-align: left; }
        .accion-btn:disabled { opacity: 0.4; cursor: not-allowed; }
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
                className={`nav-item ${item.ruta === '/personal/housekeeping' ? 'activo' : ''}`}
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
              <h2>Housekeeping</h2>
              <p>Control de limpieza de habitaciones</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Resumen */}
            <div className="resumen-bar">
              {resumen.map((r) => (
                <div
                  key={r.key}
                  className={`resumen-card ${filtroEstado === r.key ? 'activo' : ''}`}
                  onClick={() => setFiltroEstado(r.key)}
                >
                  <div className="resumen-dot" style={{ background: r.color }} />
                  <div>
                    <div className="resumen-count">{r.count}</div>
                    <div className="resumen-label">{r.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Toolbar */}
            <div className="toolbar">
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Buscar habitación..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <select className="select-filter" value={filtroPrioridad}
                onChange={(e) => setFiltroPrioridad(e.target.value)}>
                <option value="todos">Todas las prioridades</option>
                <option value="urgente">Urgente</option>
                <option value="alta">Alta</option>
                <option value="normal">Normal</option>
                <option value="baja">Baja</option>
              </select>
            </div>

            {/* Kanban */}
            {cargando ? (
              <div className="kanban">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="kanban-col">
                    <div style={{ padding: 14 }}>
                      <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 12 }} />
                    </div>
                    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {Array.from({ length: 2 }).map((__, j) => (
                        <div key={j} className="skeleton" style={{ height: 90 }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="kanban">
                {Object.entries(estadoConfig).map(([estadoKey, ec]) => {
                  const tareasCol = filtradas.filter((t) => t.estado === estadoKey)
                  return (
                    <div key={estadoKey} className="kanban-col">
                      <div className="kanban-col-header">
                        <div className="kanban-col-title">
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: ec.text }} />
                          <span style={{ color: ec.text }}>{ec.label}</span>
                        </div>
                        <span className="kanban-col-count">{tareasCol.length}</span>
                      </div>
                      <div className="kanban-col-body">
                        {tareasCol.length === 0 ? (
                          <div className="tarea-empty">Sin tareas</div>
                        ) : (
                          tareasCol.map((t) => {
                            const pc = prioridadConfig[t.prioridad] ?? prioridadConfig.normal
                            return (
                              <div key={t.id} className="tarea-card"
                                onClick={() => setSeleccionada(t)}>
                                <div className="tarea-hab">{t.habitacion_numero}</div>
                                <div className="tarea-tipo">
                                  {t.tipo_habitacion} · Piso {t.piso}
                                </div>
                                <div className="tarea-asignado">
                                  👤 {t.personal_nombre ?? 'Sin asignar'}
                                </div>
                                <span className="tarea-prioridad"
                                  style={{ background: `${pc.color}18`, color: pc.color, border: `1px solid ${pc.color}30` }}>
                                  {pc.label}
                                </span>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODAL */}
      {seleccionada && (
        <div className="modal-overlay" onClick={() => setSeleccionada(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2rem', color: '#d4af6a', lineHeight: 1 }}>
                  Hab. {seleccionada.habitacion_numero}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'rgba(240,236,228,0.45)', marginTop: 4 }}>
                  {seleccionada.tipo_habitacion} · Piso {seleccionada.piso}
                </div>
              </div>
              <button className="modal-close" onClick={() => setSeleccionada(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-field">
                  <label>Estado</label>
                  <span style={{ color: estadoConfig[seleccionada.estado]?.text }}>
                    {estadoConfig[seleccionada.estado]?.label}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Prioridad</label>
                  <span style={{ color: prioridadConfig[seleccionada.prioridad]?.color }}>
                    {prioridadConfig[seleccionada.prioridad]?.label}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Asignado a</label>
                  <span>{seleccionada.personal_nombre ?? 'Sin asignar'}</span>
                </div>
                <div className="modal-field">
                  <label>Asignación</label>
                  <span style={{ fontSize: '0.72rem' }}>
                    {seleccionada.fecha_asignacion
                      ? new Date(seleccionada.fecha_asignacion).toLocaleString('es-BO')
                      : '—'}
                  </span>
                </div>
                {seleccionada.fecha_inicio && (
                  <div className="modal-field">
                    <label>Inicio</label>
                    <span style={{ fontSize: '0.72rem' }}>
                      {new Date(seleccionada.fecha_inicio).toLocaleString('es-BO')}
                    </span>
                  </div>
                )}
                {seleccionada.fecha_fin && (
                  <div className="modal-field">
                    <label>Fin</label>
                    <span style={{ fontSize: '0.72rem' }}>
                      {new Date(seleccionada.fecha_fin).toLocaleString('es-BO')}
                    </span>
                  </div>
                )}
                {seleccionada.observaciones && (
                  <div className="modal-field full">
                    <label>Observaciones</label>
                    <span style={{ color: 'rgba(240,236,228,0.6)', fontSize: '0.8rem' }}>
                      {seleccionada.observaciones}
                    </span>
                  </div>
                )}
              </div>

              {!['verificado'].includes(seleccionada.estado) && (
                <div className="acciones-estado">
                  <div style={{ fontSize: '0.62rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.3)', marginBottom: 4 }}>
                    Cambiar estado
                  </div>
                  {seleccionada.estado === 'pendiente' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(106,184,212,0.08)', borderColor: 'rgba(106,184,212,0.25)', color: '#6ab8d4' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'en_proceso')}>
                      → Iniciar limpieza
                    </button>
                  )}
                  {seleccionada.estado === 'en_proceso' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(160,106,212,0.08)', borderColor: 'rgba(160,106,212,0.25)', color: '#a06ad4' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'terminado')}>
                      → Marcar como terminado
                    </button>
                  )}
                  {seleccionada.estado === 'terminado' && (
                    <>
                      <button className="accion-btn" disabled={procesando}
                        style={{ background: 'rgba(82,201,122,0.08)', borderColor: 'rgba(82,201,122,0.25)', color: '#52c97a' }}
                        onClick={() => cambiarEstado(seleccionada.id, 'verificado')}>
                        ✓ Verificar y marcar disponible
                      </button>
                      <button className="accion-btn" disabled={procesando}
                        style={{ background: 'rgba(224,82,82,0.08)', borderColor: 'rgba(224,82,82,0.25)', color: '#e05252' }}
                        onClick={() => cambiarEstado(seleccionada.id, 'rechazado')}>
                        ✗ Rechazar — requiere revisión
                      </button>
                    </>
                  )}
                  {seleccionada.estado === 'rechazado' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(106,184,212,0.08)', borderColor: 'rgba(106,184,212,0.25)', color: '#6ab8d4' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'en_proceso')}>
                      → Reiniciar limpieza
                    </button>
                  )}
                </div>
              )}

              {seleccionada.estado === 'verificado' && (
                <div style={{ padding: '12px 14px', background: 'rgba(82,201,122,0.06)', border: '1px solid rgba(82,201,122,0.2)', borderRadius: 8, fontSize: '0.75rem', color: '#52c97a', marginTop: 16 }}>
                  ✓ Habitación verificada y disponible
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Housekeeping