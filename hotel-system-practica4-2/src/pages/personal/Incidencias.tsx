import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getIncidencias, crearIncidencia, actualizarIncidencia } from '../../services/api'

const estadoConfig: Record<string, { bg: string; text: string; label: string }> = {
  abierta:    { bg: 'rgba(224,82,82,0.12)',   text: '#e05252', label: 'Abierta'    },
  en_proceso: { bg: 'rgba(212,175,106,0.12)', text: '#d4af6a', label: 'En proceso' },
  resuelta:   { bg: 'rgba(82,201,122,0.12)',  text: '#52c97a', label: 'Resuelta'   },
  cerrada:    { bg: 'rgba(150,150,160,0.12)', text: '#9696a0', label: 'Cerrada'    },
  cancelada:  { bg: 'rgba(100,100,110,0.12)', text: '#64646e', label: 'Cancelada'  },
}

const prioridadConfig: Record<string, { color: string; label: string }> = {
  baja:    { color: '#9696a0', label: 'Baja'    },
  normal:  { color: '#6ab8d4', label: 'Normal'  },
  alta:    { color: '#d4af6a', label: 'Alta'    },
  urgente: { color: '#e05252', label: 'Urgente' },
}

const tipoConfig: Record<string, { icon: string; color: string }> = {
  mantenimiento: { icon: '🔧', color: '#6ab8d4' },
  limpieza:      { icon: '🧹', color: '#a06ad4' },
  reclamo:       { icon: '💬', color: '#d4af6a' },
  daño:          { icon: '⚠',  color: '#e05252' },
  seguridad:     { icon: '🔒', color: '#d47a6a' },
  otro:          { icon: '📋', color: '#9696a0' },
}

type Incidencia = {
  id: string
  tipo: string
  titulo: string
  descripcion: string
  prioridad: string
  estado: string
  fecha_reporte: string
  fecha_cierre: string | null
  solucion: string | null
  reportado_por: string
  asignado_a: string | null
  habitaciones: { numero: string } | null
  reservas: { codigo_reserva: string } | null
}

const Incidencias = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [incidencias, setIncidencias] = useState<Incidencia[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroPrioridad, setFiltroPrioridad] = useState('todos')
  const [seleccionada, setSeleccionada] = useState<Incidencia | null>(null)
  const [modalNueva, setModalNueva] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [exito, setExito] = useState(false)

  // Form
  const [formHabitacion, setFormHabitacion] = useState('')
  const [formTipo, setFormTipo] = useState('mantenimiento')
  const [formTitulo, setFormTitulo] = useState('')
  const [formDescripcion, setFormDescripcion] = useState('')
  const [formPrioridad, setFormPrioridad] = useState('normal')

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarIncidencias()
    return () => clearTimeout(t)
  }, [])

  const cargarIncidencias = async () => {
    try {
      setCargando(true)
      const data = await getIncidencias()
      setIncidencias(data as Incidencia[])
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las incidencias.')
    } finally {
      setCargando(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const filtradas = incidencias.filter((i) => {
    const matchBusqueda =
      i.titulo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      i.habitaciones?.numero?.includes(busqueda) ||
      i.tipo?.toLowerCase().includes(busqueda.toLowerCase())
    const matchEstado = filtroEstado === 'todos' || i.estado === filtroEstado
    const matchPrioridad = filtroPrioridad === 'todos' || i.prioridad === filtroPrioridad
    return matchBusqueda && matchEstado && matchPrioridad
  })

  const cambiarEstado = async (id: string, nuevoEstado: string, solucion?: string) => {
    try {
      setProcesando(true)
      await actualizarIncidencia(id, nuevoEstado, solucion)
      await cargarIncidencias()
      if (seleccionada?.id === id) {
        setSeleccionada((prev) => prev
          ? { ...prev, estado: nuevoEstado, solucion: solucion ?? prev.solucion }
          : null)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setProcesando(false)
    }
  }

  const handleCrear = async () => {
    if (!formTitulo || !formDescripcion) return
    setProcesando(true)
    setError(null)
    try {
      await crearIncidencia({
        tipo: formTipo,
        titulo: formTitulo,
        descripcion: formDescripcion,
        prioridad: formPrioridad,
        reportadoPor: perfil?.id ?? '',
      })
      await cargarIncidencias()
      setExito(true)
      setTimeout(() => {
        setExito(false)
        setModalNueva(false)
        setFormHabitacion('')
        setFormTipo('mantenimiento')
        setFormTitulo('')
        setFormDescripcion('')
        setFormPrioridad('normal')
      }, 1800)
    } catch (err: any) {
      setError(err?.message ?? 'Error al crear la incidencia.')
    } finally {
      setProcesando(false)
    }
  }

  const resumen = [
    { key: 'todos',      label: 'Todas',      count: incidencias.length,                                          color: '#d4af6a' },
    { key: 'abierta',    label: 'Abiertas',   count: incidencias.filter((i) => i.estado === 'abierta').length,    color: '#e05252' },
    { key: 'en_proceso', label: 'En proceso', count: incidencias.filter((i) => i.estado === 'en_proceso').length, color: '#d4af6a' },
    { key: 'resuelta',   label: 'Resueltas',  count: incidencias.filter((i) => i.estado === 'resuelta').length,   color: '#52c97a' },
    { key: 'cerrada',    label: 'Cerradas',   count: incidencias.filter((i) => i.estado === 'cerrada').length,    color: '#9696a0' },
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
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px 10px 38px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); font-size: 0.85rem; }
        .select-filter { background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.78rem; color: rgba(240,236,228,0.6); outline: none; cursor: pointer; }
        .select-filter option { background: #1a1a22; }
        .btn-nueva { padding: 10px 20px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; white-space: nowrap; }
        .btn-nueva:hover { opacity: 0.9; transform: translateY(-1px); }
        .lista { display: flex; flex-direction: column; gap: 12px; }
        .inc-card { background: #13131a; border: 1px solid rgba(212,175,106,0.08); border-radius: 12px; padding: 18px 20px; cursor: pointer; transition: all 0.2s; display: flex; gap: 16px; align-items: flex-start; }
        .inc-card:hover { border-color: rgba(212,175,106,0.25); transform: translateX(3px); }
        .inc-tipo-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; flex-shrink: 0; }
        .inc-main { flex: 1; min-width: 0; }
        .inc-titulo { font-size: 0.88rem; font-weight: 500; color: #f0ece4; margin-bottom: 4px; }
        .inc-desc { font-size: 0.74rem; color: rgba(240,236,228,0.45); margin-bottom: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .inc-meta { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
        .inc-hab { font-family: 'Cormorant Garamond', serif; font-size: 0.9rem; color: #d4af6a; }
        .inc-fecha { font-size: 0.65rem; color: rgba(240,236,228,0.25); }
        .inc-right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; flex-shrink: 0; }
        .pill { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 9px; border-radius: 20px; }
        .empty-state { padding: 60px; text-align: center; color: rgba(240,236,228,0.2); font-size: 0.85rem; background: #13131a; border: 1px solid rgba(212,175,106,0.08); border-radius: 12px; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal { background: #13131a; border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .modal::-webkit-scrollbar { width: 3px; }
        .modal::-webkit-scrollbar-thumb { background: rgba(212,175,106,0.2); }
        .modal-header { padding: 22px 22px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .modal-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); transition: background 0.2s; flex-shrink: 0; }
        .modal-close:hover { background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 22px 22px; }
        .det-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
        .det-field label { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 3px; }
        .det-field span { font-size: 0.8rem; color: #f0ece4; }
        .det-field.full { grid-column: 1 / -1; }
        .det-desc { background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 12px; font-size: 0.78rem; color: rgba(240,236,228,0.6); line-height: 1.5; margin-bottom: 16px; }
        .acciones-bar { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid rgba(212,175,106,0.08); padding-top: 16px; }
        .accion-btn { padding: 10px 16px; border-radius: 8px; font-family: 'Montserrat', sans-serif; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; border: 1px solid; transition: all 0.2s; text-align: left; }
        .accion-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .form-group { margin-bottom: 14px; }
        .form-group label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.35); display: block; margin-bottom: 7px; }
        .form-input, .form-select { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 11px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.82rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .form-input::placeholder { color: rgba(240,236,228,0.2); }
        .form-input:focus, .form-select:focus { border-color: rgba(212,175,106,0.5); }
        .form-select option { background: #1a1a22; }
        .form-textarea { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 11px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.82rem; font-weight: 300; color: #f0ece4; outline: none; resize: vertical; min-height: 88px; transition: border-color 0.3s; }
        .form-textarea::placeholder { color: rgba(240,236,228,0.2); }
        .form-textarea:focus { border-color: rgba(212,175,106,0.5); }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .btn-primary { width: 100%; padding: 13px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; margin-top: 6px; }
        .btn-primary:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .exito-card { text-align: center; padding: 28px 16px; }
        .exito-icon { width: 52px; height: 52px; border-radius: 50%; background: rgba(82,201,122,0.12); border: 2px solid rgba(82,201,122,0.4); display: flex; align-items: center; justify-content: center; margin: 0 auto 14px; font-size: 1.3rem; }
        .exito-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; color: #52c97a; margin-bottom: 4px; }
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
                className={`nav-item ${item.ruta === '/personal/incidencias' ? 'activo' : ''}`}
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
              <h2>Incidencias</h2>
              <p>Registro y seguimiento de problemas operativos</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Resumen */}
            <div className="resumen-bar">
              {resumen.map((r) => (
                <div key={r.key}
                  className={`resumen-card ${filtroEstado === r.key ? 'activo' : ''}`}
                  onClick={() => setFiltroEstado(r.key)}>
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
                <input type="text" placeholder="Buscar por título, habitación o tipo..."
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
              <select className="select-filter" value={filtroPrioridad}
                onChange={(e) => setFiltroPrioridad(e.target.value)}>
                <option value="todos">Todas las prioridades</option>
                <option value="urgente">Urgente</option>
                <option value="alta">Alta</option>
                <option value="normal">Normal</option>
                <option value="baja">Baja</option>
              </select>
              <button className="btn-nueva" onClick={() => setModalNueva(true)}>
                + Nueva incidencia
              </button>
            </div>

            {/* Lista */}
            {cargando ? (
              <div className="lista">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 100 }} />
                ))}
              </div>
            ) : filtradas.length === 0 ? (
              <div className="empty-state">
                {busqueda || filtroEstado !== 'todos' || filtroPrioridad !== 'todos'
                  ? 'No se encontraron incidencias con ese criterio'
                  : 'No hay incidencias registradas'}
              </div>
            ) : (
              <div className="lista">
                {filtradas.map((inc) => {
                  const ec = estadoConfig[inc.estado] ?? estadoConfig.abierta
                  const pc = prioridadConfig[inc.prioridad] ?? prioridadConfig.normal
                  const tc = tipoConfig[inc.tipo] ?? tipoConfig.otro
                  return (
                    <div key={inc.id} className="inc-card" onClick={() => setSeleccionada(inc)}>
                      <div className="inc-tipo-icon"
                        style={{ background: `${tc.color}15`, border: `1px solid ${tc.color}25` }}>
                        {tc.icon}
                      </div>
                      <div className="inc-main">
                        <div className="inc-titulo">{inc.titulo}</div>
                        <div className="inc-desc">{inc.descripcion}</div>
                        <div className="inc-meta">
                          {inc.habitaciones && (
                            <span className="inc-hab">Hab. {inc.habitaciones.numero}</span>
                          )}
                          {inc.reservas && (
                            <span style={{ fontSize: '0.68rem', color: 'rgba(240,236,228,0.3)' }}>
                              {inc.reservas.codigo_reserva}
                            </span>
                          )}
                          <span className="inc-fecha">
                            {inc.fecha_reporte
                              ? new Date(inc.fecha_reporte).toLocaleString('es-BO')
                              : '—'}
                          </span>
                        </div>
                      </div>
                      <div className="inc-right">
                        <span className="pill" style={{ background: ec.bg, color: ec.text }}>
                          {ec.label}
                        </span>
                        <span className="pill" style={{
                          background: `${pc.color}15`, color: pc.color,
                          border: `1px solid ${pc.color}25`
                        }}>
                          {pc.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODAL DETALLE */}
      {seleccionada && (
        <div className="modal-overlay" onClick={() => setSeleccionada(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: '1.2rem' }}>{tipoConfig[seleccionada.tipo]?.icon}</span>
                  <span style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', color: '#d4af6a' }}>
                    {seleccionada.habitaciones ? `Hab. ${seleccionada.habitaciones.numero}` : 'Sin habitación'}
                  </span>
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#f0ece4' }}>
                  {seleccionada.titulo}
                </div>
              </div>
              <button className="modal-close" onClick={() => setSeleccionada(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="det-grid">
                <div className="det-field">
                  <label>Estado</label>
                  <span style={{ color: estadoConfig[seleccionada.estado]?.text }}>
                    {estadoConfig[seleccionada.estado]?.label}
                  </span>
                </div>
                <div className="det-field">
                  <label>Prioridad</label>
                  <span style={{ color: prioridadConfig[seleccionada.prioridad]?.color }}>
                    {prioridadConfig[seleccionada.prioridad]?.label}
                  </span>
                </div>
                <div className="det-field">
                  <label>Tipo</label>
                  <span style={{ textTransform: 'capitalize' }}>{seleccionada.tipo}</span>
                </div>
                <div className="det-field">
                  <label>Fecha reporte</label>
                  <span style={{ fontSize: '0.72rem' }}>
                    {seleccionada.fecha_reporte
                      ? new Date(seleccionada.fecha_reporte).toLocaleString('es-BO')
                      : '—'}
                  </span>
                </div>
                {seleccionada.reservas && (
                  <div className="det-field full">
                    <label>Reserva</label>
                    <span style={{ color: '#d4af6a' }}>{seleccionada.reservas.codigo_reserva}</span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.3)', marginBottom: 6 }}>
                  Descripción
                </div>
                <div className="det-desc">{seleccionada.descripcion}</div>
              </div>

              {seleccionada.solucion && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#52c97a', marginBottom: 6 }}>
                    Solución aplicada
                  </div>
                  <div className="det-desc" style={{ borderColor: 'rgba(82,201,122,0.15)', background: 'rgba(82,201,122,0.04)' }}>
                    {seleccionada.solucion}
                  </div>
                </div>
              )}

              {!['cerrada', 'cancelada'].includes(seleccionada.estado) && (
                <div className="acciones-bar">
                  <div style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.3)', marginBottom: 4 }}>
                    Cambiar estado
                  </div>
                  {seleccionada.estado === 'abierta' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(212,175,106,0.08)', borderColor: 'rgba(212,175,106,0.25)', color: '#d4af6a' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'en_proceso')}>
                      → Tomar en proceso
                    </button>
                  )}
                  {seleccionada.estado === 'en_proceso' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(82,201,122,0.08)', borderColor: 'rgba(82,201,122,0.25)', color: '#52c97a' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'resuelta', 'Incidencia resuelta por el personal.')}>
                      ✓ Marcar como resuelta
                    </button>
                  )}
                  {seleccionada.estado === 'resuelta' && (
                    <button className="accion-btn" disabled={procesando}
                      style={{ background: 'rgba(150,150,160,0.08)', borderColor: 'rgba(150,150,160,0.25)', color: '#9696a0' }}
                      onClick={() => cambiarEstado(seleccionada.id, 'cerrada')}>
                      ✗ Cerrar incidencia
                    </button>
                  )}
                  <button className="accion-btn" disabled={procesando}
                    style={{ background: 'rgba(100,100,110,0.06)', borderColor: 'rgba(100,100,110,0.2)', color: '#64646e' }}
                    onClick={() => cambiarEstado(seleccionada.id, 'cancelada')}>
                    Cancelar incidencia
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA */}
      {modalNueva && (
        <div className="modal-overlay"
          onClick={() => !procesando && !exito && setModalNueva(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.4rem', color: '#d4af6a', fontWeight: 300 }}>
                Nueva incidencia
              </div>
              {!procesando && !exito && (
                <button className="modal-close" onClick={() => setModalNueva(false)}>✕</button>
              )}
            </div>
            <div className="modal-body">
              {exito ? (
                <div className="exito-card">
                  <div className="exito-icon">✓</div>
                  <div className="exito-titulo">Incidencia registrada</div>
                  <div className="exito-sub">La incidencia fue creada correctamente</div>
                </div>
              ) : (
                <>
                  {error && <div className="error-box">{error}</div>}
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Habitación (opcional)</label>
                      <input type="text" className="form-input" placeholder="Ej: 201"
                        value={formHabitacion} onChange={(e) => setFormHabitacion(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Tipo</label>
                      <select className="form-select" value={formTipo}
                        onChange={(e) => setFormTipo(e.target.value)}>
                        <option value="mantenimiento">Mantenimiento</option>
                        <option value="limpieza">Limpieza</option>
                        <option value="reclamo">Reclamo</option>
                        <option value="daño">Daño</option>
                        <option value="seguridad">Seguridad</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Título</label>
                    <input type="text" className="form-input"
                      placeholder="Título breve de la incidencia..."
                      value={formTitulo} onChange={(e) => setFormTitulo(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Descripción</label>
                    <textarea className="form-textarea"
                      placeholder="Describe el problema con detalle..."
                      value={formDescripcion}
                      onChange={(e) => setFormDescripcion(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Prioridad</label>
                    <select className="form-select" value={formPrioridad}
                      onChange={(e) => setFormPrioridad(e.target.value)}>
                      <option value="baja">Baja</option>
                      <option value="normal">Normal</option>
                      <option value="alta">Alta</option>
                      <option value="urgente">Urgente</option>
                    </select>
                  </div>
                  <button className="btn-primary"
                    disabled={!formTitulo || !formDescripcion || procesando}
                    onClick={handleCrear}>
                    {procesando
                      ? <span className="loading-text">Registrando...</span>
                      : 'Registrar incidencia'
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

export default Incidencias