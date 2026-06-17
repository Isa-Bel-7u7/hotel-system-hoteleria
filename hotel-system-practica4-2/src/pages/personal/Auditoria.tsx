import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAuditoria } from '../../services/api'

const accionConfig: Record<string, { bg: string; text: string; label: string }> = {
  INSERT: { bg: 'rgba(82,201,122,0.1)',  text: '#52c97a', label: 'Crear'    },
  UPDATE: { bg: 'rgba(212,175,106,0.1)', text: '#d4af6a', label: 'Editar'   },
  DELETE: { bg: 'rgba(224,82,82,0.1)',   text: '#e05252', label: 'Eliminar' },
  SELECT: { bg: 'rgba(106,184,212,0.1)', text: '#6ab8d4', label: 'Consulta' },
}

const tablaIconos: Record<string, string> = {
  checkin:             '✓',
  checkout:            '↗',
  reservas:            '📅',
  pagos:               '💳',
  comprobantes:        '🧾',
  habitaciones:        '🛏',
  housekeeping:        '🧹',
  incidencias:         '⚠',
  usuarios:            '👤',
  clientes:            '👥',
  personal:            '🪪',
  pre_checkin:         '📋',
  bloqueos_habitacion: '🔒',
  tipos_habitacion:    '🏷',
  metodos_pago:        '💰',
  tarifas:             '📊',
}

type RegistroAuditoria = {
  id: string
  accion: string
  tabla_afectada: string
  descripcion: string
  ip_origen: string
  created_at: string
  usuarios: { nombre_completo: string } | null
}

const Auditoria = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [registros, setRegistros] = useState<RegistroAuditoria[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroAccion, setFiltroAccion] = useState('todos')
  const [filtroTabla, setFiltroTabla] = useState('todos')
  const [seleccionado, setSeleccionado] = useState<RegistroAuditoria | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarAuditoria()
    return () => clearTimeout(t)
  }, [])

  const cargarAuditoria = async () => {
    try {
      setCargando(true)
      const data = await getAuditoria()
      setRegistros(data as RegistroAuditoria[])
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar los registros de auditoría.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const tablas = [...new Set(registros.map((r) => r.tabla_afectada).filter(Boolean))].sort()

  const filtrados = registros.filter((r) => {
    const matchBusqueda =
      r.usuarios?.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      r.descripcion?.toLowerCase().includes(busqueda.toLowerCase()) ||
      r.tabla_afectada?.toLowerCase().includes(busqueda.toLowerCase())
    const matchAccion = filtroAccion === 'todos' || r.accion === filtroAccion
    const matchTabla = filtroTabla === 'todos' || r.tabla_afectada === filtroTabla
    return matchBusqueda && matchAccion && matchTabla
  })

  const resumen = [
    { label: 'Total registros', valor: registros.length,                                          color: '#d4af6a' },
    { label: 'Creaciones',      valor: registros.filter((r) => r.accion === 'INSERT').length,     color: '#52c97a' },
    { label: 'Ediciones',       valor: registros.filter((r) => r.accion === 'UPDATE').length,     color: '#d4af6a' },
    { label: 'Eliminaciones',   valor: registros.filter((r) => r.accion === 'DELETE').length,     color: '#e05252' },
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
        .resumen-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
        @media (max-width: 900px) { .resumen-grid { grid-template-columns: repeat(2, 1fr); } }
        .resumen-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 10px; padding: 16px 18px; }
        .resumen-label { font-size: 0.62rem; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); margin-bottom: 6px; }
        .resumen-valor { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 300; line-height: 1; }
        .toolbar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
        .search-box { flex: 1; min-width: 220px; position: relative; }
        .search-box input { width: 100%; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px 10px 38px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); font-size: 0.85rem; }
        .select-filter { background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.78rem; color: rgba(240,236,228,0.6); outline: none; cursor: pointer; }
        .select-filter option { background: #1a1a22; }
        .tabla-wrapper { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .tabla-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .tabla-titulo { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .tabla-count { font-size: 0.68rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; }
        table { width: 100%; border-collapse: collapse; }
        thead th { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.25); text-align: left; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        tbody tr { border-bottom: 1px solid rgba(255,255,255,0.03); transition: background 0.15s; cursor: pointer; }
        tbody tr:last-child { border-bottom: none; }
        tbody tr:hover { background: rgba(212,175,106,0.04); }
        tbody td { padding: 12px 16px; font-size: 0.76rem; color: rgba(240,236,228,0.7); vertical-align: middle; }
        .td-tabla { display: flex; align-items: center; gap: 8px; }
        .td-tabla-icon { width: 26px; height: 26px; border-radius: 6px; background: rgba(212,175,106,0.08); display: flex; align-items: center; justify-content: center; font-size: 0.75rem; flex-shrink: 0; }
        .td-desc { max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.74rem; }
        .td-fecha { font-size: 0.68rem; color: rgba(240,236,228,0.35); white-space: nowrap; }
        .td-ip { font-size: 0.65rem; color: rgba(240,236,228,0.25); font-family: monospace; }
        .pill { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 9px; border-radius: 20px; }
        .empty-state { padding: 56px; text-align: center; color: rgba(240,236,228,0.2); font-size: 0.82rem; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .readonly-banner { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: rgba(212,175,106,0.06); border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; margin-bottom: 20px; font-size: 0.75rem; color: rgba(240,236,228,0.5); }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal { background: #13131a; border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .modal::-webkit-scrollbar { width: 3px; }
        .modal::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); }
        .modal-header { padding: 22px 22px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: flex-start; justify-content: space-between; }
        .modal-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); transition: background 0.2s; flex-shrink: 0; }
        .modal-close:hover { background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 22px 24px; }
        .det-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
        .det-field label { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 3px; }
        .det-field span { font-size: 0.8rem; color: #f0ece4; }
        .det-field.full { grid-column: 1 / -1; }
        .json-block { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 12px; font-size: 0.7rem; color: rgba(240,236,228,0.5); font-family: monospace; line-height: 1.5; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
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
                className={`nav-item ${item.ruta === '/personal/auditoria' ? 'activo' : ''}`}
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
              <h2>Auditoría</h2>
              <p>Historial de acciones del sistema</p>
            </div>
          </div>

          <div className="content">
            <div className="readonly-banner">
              🔒 Los registros de auditoría son de solo lectura y no pueden ser modificados.
            </div>

            {error && <div className="error-box">{error}</div>}

            {/* Resumen */}
            <div className="resumen-grid">
              {resumen.map((r) => (
                <div key={r.label} className="resumen-card">
                  <div className="resumen-label">{r.label}</div>
                  <div className="resumen-valor" style={{ color: r.color }}>{r.valor}</div>
                </div>
              ))}
            </div>

            {/* Toolbar */}
            <div className="toolbar">
              <div className="search-box">
                <span className="search-icon">🔍</span>
                <input type="text"
                  placeholder="Buscar por usuario, descripción o tabla..."
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
              <select className="select-filter" value={filtroAccion}
                onChange={(e) => setFiltroAccion(e.target.value)}>
                <option value="todos">Todas las acciones</option>
                <option value="INSERT">Crear</option>
                <option value="UPDATE">Editar</option>
                <option value="DELETE">Eliminar</option>
              </select>
              <select className="select-filter" value={filtroTabla}
                onChange={(e) => setFiltroTabla(e.target.value)}>
                <option value="todos">Todas las tablas</option>
                {tablas.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tabla */}
            <div className="tabla-wrapper">
              <div className="tabla-header">
                <span className="tabla-titulo">Registros de auditoría</span>
                <span className="tabla-count">{filtrados.length} registros</span>
              </div>
              {cargando ? (
                <div style={{ padding: 20 }}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton"
                      style={{ height: 44, marginBottom: 8 }} />
                  ))}
                </div>
              ) : filtrados.length === 0 ? (
                <div className="empty-state">
                  {busqueda || filtroAccion !== 'todos' || filtroTabla !== 'todos'
                    ? 'No se encontraron registros con ese criterio'
                    : 'No hay registros de auditoría'}
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Usuario</th>
                      <th>Acción</th>
                      <th>Tabla</th>
                      <th>Descripción</th>
                      <th>IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((r) => {
                      const ac = accionConfig[r.accion] ?? accionConfig.INSERT
                      const icono = tablaIconos[r.tabla_afectada] ?? '📋'
                      return (
                        <tr key={r.id} onClick={() => setSeleccionado(r)}>
                          <td className="td-fecha">
                            {r.created_at
                              ? new Date(r.created_at).toLocaleString('es-BO')
                              : '—'}
                          </td>
                          <td style={{ fontWeight: 500, color: '#f0ece4', fontSize: '0.76rem' }}>
                            {r.usuarios?.nombre_completo ?? 'Sistema'}
                          </td>
                          <td>
                            <span className="pill"
                              style={{ background: ac.bg, color: ac.text }}>
                              {ac.label}
                            </span>
                          </td>
                          <td>
                            <div className="td-tabla">
                              <div className="td-tabla-icon">{icono}</div>
                              <span style={{ fontSize: '0.72rem', color: 'rgba(240,236,228,0.5)', fontFamily: 'monospace' }}>
                                {r.tabla_afectada}
                              </span>
                            </div>
                          </td>
                          <td className="td-desc">{r.descripcion}</td>
                          <td className="td-ip">{r.ip_origen ?? '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* MODAL DETALLE */}
      {seleccionado && (
        <div className="modal-overlay" onClick={() => setSeleccionado(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: '1.1rem' }}>
                    {tablaIconos[seleccionado.tabla_afectada] ?? '📋'}
                  </span>
                  <span style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', color: '#d4af6a', fontWeight: 300 }}>
                    {seleccionado.tabla_afectada}
                  </span>
                  <span className="pill" style={{
                    background: accionConfig[seleccionado.accion]?.bg,
                    color: accionConfig[seleccionado.accion]?.text,
                  }}>
                    {accionConfig[seleccionado.accion]?.label}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(240,236,228,0.35)' }}>
                  {seleccionado.created_at
                    ? new Date(seleccionado.created_at).toLocaleString('es-BO')
                    : '—'}
                </div>
              </div>
              <button className="modal-close" onClick={() => setSeleccionado(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="det-grid">
                <div className="det-field">
                  <label>Usuario</label>
                  <span>{seleccionado.usuarios?.nombre_completo ?? 'Sistema'}</span>
                </div>
                <div className="det-field">
                  <label>IP origen</label>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                    {seleccionado.ip_origen ?? '—'}
                  </span>
                </div>
                <div className="det-field full">
                  <label>Descripción</label>
                  <span style={{ color: 'rgba(240,236,228,0.7)', lineHeight: 1.5, display: 'block' }}>
                    {seleccionado.descripcion}
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.3)', marginBottom: 8 }}>
                  Datos del registro
                </div>
                <div className="json-block">
                  {JSON.stringify({
                    id: seleccionado.id,
                    accion: seleccionado.accion,
                    tabla: seleccionado.tabla_afectada,
                    usuario: seleccionado.usuarios?.nombre_completo ?? 'Sistema',
                    fecha: seleccionado.created_at,
                    ip: seleccionado.ip_origen,
                  }, null, 2)}
                </div>
              </div>

              <div style={{ padding: '10px 14px', background: 'rgba(212,175,106,0.05)', border: '1px solid rgba(212,175,106,0.12)', borderRadius: 8, fontSize: '0.72rem', color: 'rgba(240,236,228,0.35)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🔒</span>
                Este registro no puede ser modificado ni eliminado
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Auditoria