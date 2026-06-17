import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getHabitaciones, actualizarEstadoHabitacion, getTiposHabitacion, crearHabitacion } from '../../services/api'

const estadoConfig: Record<string, { bg: string; text: string; label: string }> = {
  disponible:     { bg: 'rgba(82,201,122,0.12)',  text: '#52c97a', label: 'Disponible'     },
  ocupada:        { bg: 'rgba(212,175,106,0.12)', text: '#d4af6a', label: 'Ocupada'        },
  reservada:      { bg: 'rgba(106,184,212,0.12)', text: '#6ab8d4', label: 'Reservada'      },
  limpieza:       { bg: 'rgba(160,106,212,0.12)', text: '#a06ad4', label: 'Limpieza'       },
  mantenimiento:  { bg: 'rgba(212,122,106,0.12)', text: '#d47a6a', label: 'Mantenimiento'  },
  bloqueada:      { bg: 'rgba(150,150,160,0.12)', text: '#9696a0', label: 'Bloqueada'      },
  fuera_servicio: { bg: 'rgba(100,100,110,0.12)', text: '#64646e', label: 'Fuera servicio' },
}

type Habitacion = {
  id: string
  numero: string
  piso: number
  estado: string
  descripcion: string
  disponible_online: boolean
  observaciones: string
  tipos_habitacion: {
    id: string
    nombre: string
    capacidad_adultos: number
    capacidad_ninos: number
    numero_camas: number
    tipo_cama: string
    precio_base: number
    descripcion: string
  }
}

type TipoHabitacion = {
  id: string
  nombre: string
  precio_base: number
  capacidad_adultos: number
}

type Vista = 'grid' | 'lista'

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

const Habitaciones = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [sidebarAbierto, setSidebarAbierto] = useState(true)
  const [habitaciones, setHabitaciones] = useState<Habitacion[]>([])
  const [tiposHab, setTiposHab] = useState<TipoHabitacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<Vista>('grid')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroPiso, setFiltroPiso] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionada, setSeleccionada] = useState<Habitacion | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)

  // Modal nueva habitación
  const [modalNueva, setModalNueva] = useState(false)
  const [formNumero, setFormNumero] = useState('')
  const [formPiso, setFormPiso] = useState(1)
  const [formTipoId, setFormTipoId] = useState('')
  const [formDescripcion, setFormDescripcion] = useState('')
  const [formDisponibleOnline, setFormDisponibleOnline] = useState(true)
  const [procesandoNueva, setProcesandoNueva] = useState(false)
  const [exitoNueva, setExitoNueva] = useState(false)
  const [errorNueva, setErrorNueva] = useState<string | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      setCargando(true)
      const [habsData, tiposData] = await Promise.all([
        getHabitaciones(),
        getTiposHabitacion(),
      ])
      setHabitaciones(habsData as Habitacion[])
      setTiposHab(tiposData as TipoHabitacion[])
      if (tiposData.length > 0) setFormTipoId((tiposData[0] as TipoHabitacion).id)
    } catch (err) {
      console.error(err)
      setError('No se pudieron cargar las habitaciones.')
    } finally {
      setCargando(false)
    }
  }

  const handleCambiarEstado = async (id: string, nuevoEstado: string) => {
    try {
      setCambiandoEstado(true)
      await actualizarEstadoHabitacion(id, nuevoEstado)
      await cargarDatos()
      if (seleccionada?.id === id) {
        setSeleccionada((prev) => prev ? { ...prev, estado: nuevoEstado } : null)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setCambiandoEstado(false)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const abrirModalNueva = () => {
    setModalNueva(true)
    setExitoNueva(false)
    setErrorNueva(null)
    setFormNumero('')
    setFormPiso(1)
    setFormTipoId(tiposHab[0]?.id ?? '')
    setFormDescripcion('')
    setFormDisponibleOnline(true)
  }

  const handleCrearHabitacion = async () => {
    if (!formNumero || !formTipoId) return
    setProcesandoNueva(true)
    setErrorNueva(null)
    try {
      await crearHabitacion({
        numero: formNumero,
        piso: formPiso,
        tipoHabitacionId: formTipoId,
        descripcion: formDescripcion || undefined,
        disponibleOnline: formDisponibleOnline,
      })
      setExitoNueva(true)
      await cargarDatos()
      setTimeout(() => {
        setExitoNueva(false)
        setModalNueva(false)
      }, 2000)
    } catch (err: any) {
      setErrorNueva(err?.message ?? 'Error al crear la habitación.')
    } finally {
      setProcesandoNueva(false)
    }
  }

  const pisos = [...new Set(habitaciones.map((h) => h.piso))].sort((a, b) => a - b)

  const filtradas = habitaciones.filter((h) => {
    const matchEstado = filtroEstado === 'todos' || h.estado === filtroEstado
    const matchPiso = filtroPiso === 'todos' || h.piso === Number(filtroPiso)
    const matchBusqueda =
      h.numero.includes(busqueda) ||
      h.tipos_habitacion?.nombre?.toLowerCase().includes(busqueda.toLowerCase())
    return matchEstado && matchPiso && matchBusqueda
  })

  const resumen = Object.entries(estadoConfig).map(([key, val]) => ({
    key, ...val,
    count: habitaciones.filter((h) => h.estado === key).length,
  })).filter((e) => e.count > 0)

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
        .resumen-grid { display: flex; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
        .resumen-card { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 10px; cursor: pointer; transition: all 0.2s; }
        .resumen-card:hover { border-color: rgba(212,175,106,0.25); transform: translateY(-1px); }
        .resumen-card.activo { border-color: rgba(212,175,106,0.4); background: rgba(212,175,106,0.05); }
        .resumen-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .resumen-count { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #f0ece4; line-height: 1; }
        .resumen-label { font-size: 0.65rem; color: rgba(240,236,228,0.4); letter-spacing: 0.06em; margin-top: 1px; }
        .toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
        .search-box { flex: 1; min-width: 200px; position: relative; }
        .search-box input { width: 100%; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 16px 10px 38px; font-family: 'Montserrat', sans-serif; font-size: 0.8rem; color: #f0ece4; outline: none; transition: border-color 0.3s; }
        .search-box input::placeholder { color: rgba(240,236,228,0.25); }
        .search-box input:focus { border-color: rgba(212,175,106,0.4); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: rgba(240,236,228,0.3); }
        .select-filter { background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; padding: 10px 14px; font-family: 'Montserrat', sans-serif; font-size: 0.78rem; color: rgba(240,236,228,0.6); outline: none; cursor: pointer; }
        .select-filter option { background: #1a1a22; }
        .vista-btns { display: flex; gap: 6px; }
        .vista-btn { width: 36px; height: 36px; background: #13131a; border: 1px solid rgba(212,175,106,0.15); border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; font-size: 0.9rem; }
        .vista-btn.activo { background: rgba(212,175,106,0.12); border-color: rgba(212,175,106,0.35); }
        .btn-nueva { padding: 10px 18px; border-radius: 8px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0a0a; transition: opacity 0.2s, transform 0.15s; white-space: nowrap; }
        .btn-nueva:hover { opacity: 0.9; transform: translateY(-1px); }
        .hab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
        .hab-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; padding: 20px; cursor: pointer; transition: all 0.25s; position: relative; overflow: hidden; }
        .hab-card:hover { border-color: rgba(212,175,106,0.3); transform: translateY(-3px); }
        .hab-card-corner { position: absolute; top: 0; right: 0; width: 40px; height: 40px; }
        .hab-card-numero { font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; font-weight: 300; line-height: 1; margin-bottom: 4px; }
        .hab-card-tipo { font-size: 0.68rem; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(240,236,228,0.4); margin-bottom: 16px; }
        .hab-card-info { display: flex; gap: 12px; margin-bottom: 16px; }
        .hab-info-item { font-size: 0.7rem; color: rgba(240,236,228,0.45); }
        .hab-info-item span { display: block; font-size: 0.62rem; color: rgba(240,236,228,0.25); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 2px; }
        .hab-card-precio { font-family: 'Cormorant Garamond', serif; font-size: 1.1rem; color: #d4af6a; margin-bottom: 12px; }
        .hab-estado-pill { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; }
        .tabla-wrapper { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 12px; overflow: hidden; }
        .tabla-header { padding: 16px 20px; border-bottom: 1px solid rgba(212,175,106,0.07); display: flex; align-items: center; justify-content: space-between; }
        .tabla-titulo { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.5); }
        .tabla-count { font-size: 0.68rem; background: rgba(212,175,106,0.1); color: #d4af6a; padding: 3px 10px; border-radius: 20px; }
        table { width: 100%; border-collapse: collapse; }
        thead th { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.25); text-align: left; padding: 12px 20px; border-bottom: 1px solid rgba(255,255,255,0.04); }
        tbody tr { border-bottom: 1px solid rgba(255,255,255,0.03); transition: background 0.15s; cursor: pointer; }
        tbody tr:last-child { border-bottom: none; }
        tbody tr:hover { background: rgba(212,175,106,0.04); }
        tbody td { padding: 13px 20px; font-size: 0.78rem; color: rgba(240,236,228,0.7); vertical-align: middle; }
        .td-numero { font-family: 'Cormorant Garamond', serif; font-size: 1.1rem; color: #d4af6a; }
        .estado-pill { display: inline-block; font-size: 0.6rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; }
        .btn-accion { padding: 5px 12px; border-radius: 6px; font-size: 0.65rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; border: 1px solid; font-family: 'Montserrat', sans-serif; transition: all 0.15s; background: rgba(212,175,106,0.08); border-color: rgba(212,175,106,0.25); color: #d4af6a; }
        .btn-accion:hover { background: rgba(212,175,106,0.16); }
        .empty-state { padding: 60px; text-align: center; color: rgba(240,236,228,0.25); font-size: 0.85rem; }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .error-box { background: rgba(224,82,82,0.08); border: 1px solid rgba(224,82,82,0.2); border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 0.78rem; color: #e05252; }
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
        .modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
        .modal-field label { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 4px; }
        .modal-field span { font-size: 0.82rem; color: #f0ece4; }
        .estado-selector { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
        .estado-option { padding: 6px 12px; border-radius: 20px; font-size: 0.62rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; border: 1px solid; transition: all 0.2s; font-family: 'Montserrat', sans-serif; }
        .estado-option:disabled { opacity: 0.4; cursor: not-allowed; }
        .toggle-check { display: flex; align-items: center; gap: 10px; cursor: pointer; }
        .toggle-box { width: 40px; height: 22px; border-radius: 11px; background: rgba(255,255,255,0.06); border: 1px solid rgba(212,175,106,0.2); position: relative; transition: all 0.2s; }
        .toggle-box.on { background: rgba(82,201,122,0.2); border-color: rgba(82,201,122,0.4); }
        .toggle-thumb { width: 16px; height: 16px; border-radius: 50%; background: rgba(240,236,228,0.4); position: absolute; top: 2px; left: 2px; transition: all 0.2s; }
        .toggle-box.on .toggle-thumb { left: 20px; background: #52c97a; }
        .toggle-label { font-size: 0.78rem; color: rgba(240,236,228,0.6); }
        .btn-crear { width: 100%; padding: 13px; border-radius: 8px; border: none; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; transition: all 0.2s; cursor: pointer; margin-top: 6px; }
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
                className={`nav-item ${item.ruta === '/personal/habitaciones' ? 'activo' : ''}`}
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
              <h2>Habitaciones</h2>
              <p>Gestión y estado de habitaciones</p>
            </div>
          </div>

          <div className="content">
            {error && <div className="error-box">{error}</div>}

            {/* Resumen */}
            <div className="resumen-grid">
              <div className={`resumen-card ${filtroEstado === 'todos' ? 'activo' : ''}`}
                onClick={() => setFiltroEstado('todos')}>
                <div className="resumen-dot" style={{ background: '#d4af6a' }} />
                <div>
                  <div className="resumen-count">{habitaciones.length}</div>
                  <div className="resumen-label">Todas</div>
                </div>
              </div>
              {resumen.map((r) => (
                <div key={r.key}
                  className={`resumen-card ${filtroEstado === r.key ? 'activo' : ''}`}
                  onClick={() => setFiltroEstado(r.key)}>
                  <div className="resumen-dot" style={{ background: r.text }} />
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
                <input type="text" placeholder="Buscar por número o tipo..."
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
              <select className="select-filter" value={filtroPiso}
                onChange={(e) => setFiltroPiso(e.target.value)}>
                <option value="todos">Todos los pisos</option>
                {pisos.map((p) => (
                  <option key={p} value={p}>Piso {p}</option>
                ))}
              </select>
              <div className="vista-btns">
                <div className={`vista-btn ${vista === 'grid' ? 'activo' : ''}`}
                  onClick={() => setVista('grid')}>⊞</div>
                <div className={`vista-btn ${vista === 'lista' ? 'activo' : ''}`}
                  onClick={() => setVista('lista')}>☰</div>
              </div>
              <button className="btn-nueva" onClick={abrirModalNueva}>
                + Nueva habitación
              </button>
            </div>

            {/* Vista Grid */}
            {vista === 'grid' && (
              <div className="hab-grid">
                {cargando ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="hab-card">
                      <div className="skeleton" style={{ height: 48, width: '50%', marginBottom: 8 }} />
                      <div className="skeleton" style={{ height: 12, width: '70%', marginBottom: 20 }} />
                      <div className="skeleton" style={{ height: 10, width: '60%', marginBottom: 12 }} />
                      <div className="skeleton" style={{ height: 24, width: '40%' }} />
                    </div>
                  ))
                ) : filtradas.length === 0 ? (
                  <div className="empty-state" style={{ gridColumn: '1/-1' }}>
                    No se encontraron habitaciones
                  </div>
                ) : (
                  filtradas.map((h) => {
                    const ec = estadoConfig[h.estado] ?? estadoConfig.disponible
                    return (
                      <div key={h.id} className="hab-card" onClick={() => setSeleccionada(h)}>
                        <div className="hab-card-corner"
                          style={{ background: `linear-gradient(225deg, ${ec.text}22 0%, transparent 60%)` }} />
                        <div className="hab-card-numero" style={{ color: ec.text }}>{h.numero}</div>
                        <div className="hab-card-tipo">
                          {h.tipos_habitacion?.nombre ?? '—'} · Piso {h.piso}
                        </div>
                        <div className="hab-card-info">
                          <div className="hab-info-item">
                            <span>Capacidad</span>
                            {h.tipos_habitacion?.capacidad_adultos ?? '—'} pers.
                          </div>
                          <div className="hab-info-item">
                            <span>Camas</span>
                            {h.tipos_habitacion?.numero_camas ?? '—'} {h.tipos_habitacion?.tipo_cama ?? ''}
                          </div>
                        </div>
                        <div className="hab-card-precio">
                          {h.tipos_habitacion?.precio_base
                            ? `Bs. ${h.tipos_habitacion.precio_base} / noche`
                            : '—'}
                        </div>
                        <span className="hab-estado-pill"
                          style={{ background: ec.bg, color: ec.text }}>
                          {ec.label}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {/* Vista Lista */}
            {vista === 'lista' && (
              <div className="tabla-wrapper">
                <div className="tabla-header">
                  <span className="tabla-titulo">Lista de habitaciones</span>
                  <span className="tabla-count">{filtradas.length} habitaciones</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Número</th>
                      <th>Tipo</th>
                      <th>Piso</th>
                      <th>Capacidad</th>
                      <th>Precio/noche</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargando ? (
                      Array.from({ length: 6 }).map((_, i) => (
                        <tr key={i}>
                          {Array.from({ length: 7 }).map((__, j) => (
                            <td key={j}><div className="skeleton" style={{ height: 14, width: '80%' }} /></td>
                          ))}
                        </tr>
                      ))
                    ) : filtradas.length === 0 ? (
                      <tr><td colSpan={7}><div className="empty-state">No se encontraron habitaciones</div></td></tr>
                    ) : (
                      filtradas.map((h) => {
                        const ec = estadoConfig[h.estado] ?? estadoConfig.disponible
                        return (
                          <tr key={h.id} onClick={() => setSeleccionada(h)}>
                            <td className="td-numero">{h.numero}</td>
                            <td>{h.tipos_habitacion?.nombre ?? '—'}</td>
                            <td>Piso {h.piso}</td>
                            <td>{h.tipos_habitacion?.capacidad_adultos ?? '—'} pers.</td>
                            <td style={{ color: '#d4af6a' }}>
                              {h.tipos_habitacion?.precio_base ? `Bs. ${h.tipos_habitacion.precio_base}` : '—'}
                            </td>
                            <td>
                              <span className="estado-pill" style={{ background: ec.bg, color: ec.text }}>
                                {ec.label}
                              </span>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <button className="btn-accion" onClick={() => setSeleccionada(h)}>Ver</button>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODAL DETALLE / CAMBIAR ESTADO */}
      {seleccionada && (
        <div className="modal-overlay" onClick={() => setSeleccionada(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2rem', color: '#d4af6a', lineHeight: 1 }}>
                  Hab. {seleccionada.numero}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'rgba(240,236,228,0.45)', marginTop: 4 }}>
                  {seleccionada.tipos_habitacion?.nombre ?? '—'} · Piso {seleccionada.piso}
                </div>
              </div>
              <button className="modal-close" onClick={() => setSeleccionada(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-field">
                  <label>Estado actual</label>
                  <span style={{ color: estadoConfig[seleccionada.estado]?.text }}>
                    {estadoConfig[seleccionada.estado]?.label}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Precio por noche</label>
                  <span style={{ color: '#d4af6a' }}>
                    {seleccionada.tipos_habitacion?.precio_base
                      ? `Bs. ${seleccionada.tipos_habitacion.precio_base}`
                      : '—'}
                  </span>
                </div>
                <div className="modal-field">
                  <label>Capacidad</label>
                  <span>
                    {seleccionada.tipos_habitacion?.capacidad_adultos ?? '—'} adultos,{' '}
                    {seleccionada.tipos_habitacion?.capacidad_ninos ?? '—'} niños
                  </span>
                </div>
                <div className="modal-field">
                  <label>Camas</label>
                  <span>
                    {seleccionada.tipos_habitacion?.numero_camas ?? '—'} ·{' '}
                    {seleccionada.tipos_habitacion?.tipo_cama ?? '—'}
                  </span>
                </div>
                {seleccionada.descripcion && (
                  <div className="modal-field" style={{ gridColumn: '1/-1' }}>
                    <label>Descripción</label>
                    <span style={{ color: 'rgba(240,236,228,0.6)', fontSize: '0.8rem' }}>
                      {seleccionada.descripcion}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: '0.62rem', fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.3)', marginBottom: 10 }}>
                  Cambiar estado
                </div>
                <div className="estado-selector">
                  {Object.entries(estadoConfig).map(([key, val]) => (
                    <button key={key} className="estado-option"
                      disabled={cambiandoEstado || seleccionada.estado === key}
                      style={{
                        background: seleccionada.estado === key ? val.bg : 'transparent',
                        borderColor: seleccionada.estado === key ? val.text : 'rgba(255,255,255,0.08)',
                        color: seleccionada.estado === key ? val.text : 'rgba(240,236,228,0.35)',
                      }}
                      onClick={() => handleCambiarEstado(seleccionada.id, key)}>
                      {val.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVA HABITACIÓN */}
      {modalNueva && (
        <div className="modal-overlay"
          onClick={() => !procesandoNueva && !exitoNueva && setModalNueva(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.4rem', color: '#d4af6a', fontWeight: 300 }}>
                  Nueva habitación
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(240,236,228,0.4)', marginTop: 4 }}>
                  Registrar habitación en el sistema
                </div>
              </div>
              {!procesandoNueva && !exitoNueva && (
                <button className="modal-close" onClick={() => setModalNueva(false)}>✕</button>
              )}
            </div>
            <div className="modal-body">
              {exitoNueva ? (
                <div style={{ textAlign: 'center', padding: '32px 20px' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(82,201,122,0.12)', border: '2px solid rgba(82,201,122,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '1.4rem' }}>✓</div>
                  <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.6rem', color: '#52c97a', marginBottom: 6 }}>Habitación creada</div>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(240,236,228,0.4)' }}>La habitación fue registrada correctamente</div>
                </div>
              ) : (
                <>
                  {errorNueva && (
                    <div className="error-box" style={{ marginBottom: 16 }}>{errorNueva}</div>
                  )}

                  {/* Número y piso */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                    <div>
                      <label style={labelStyle}>Número de habitación</label>
                      <input type="text" style={inputStyle}
                        placeholder="Ej: 201"
                        value={formNumero}
                        onChange={(e) => setFormNumero(e.target.value)} />
                    </div>
                    <div>
                      <label style={labelStyle}>Piso</label>
                      <input type="number" min={1} style={inputStyle}
                        value={formPiso}
                        onChange={(e) => setFormPiso(Number(e.target.value))} />
                    </div>
                  </div>

                  {/* Tipo */}
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>Tipo de habitación</label>
                    <select style={inputStyle} value={formTipoId}
                      onChange={(e) => setFormTipoId(e.target.value)}>
                      {tiposHab.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nombre} — Bs. {t.precio_base} / noche · hasta {t.capacidad_adultos} adultos
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Descripción */}
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>Descripción (opcional)</label>
                    <textarea
                      style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
                      placeholder="Características especiales de esta habitación..."
                      value={formDescripcion}
                      onChange={(e) => setFormDescripcion(e.target.value)}
                    />
                  </div>

                  {/* Disponible online */}
                  <div style={{ marginBottom: 20 }}>
                    <label style={labelStyle}>Disponible para reservas online</label>
                    <div className="toggle-check"
                      onClick={() => setFormDisponibleOnline(!formDisponibleOnline)}>
                      <div className={`toggle-box ${formDisponibleOnline ? 'on' : ''}`}>
                        <div className="toggle-thumb" />
                      </div>
                      <span className="toggle-label">
                        {formDisponibleOnline ? 'Sí, visible para clientes' : 'No, solo uso interno'}
                      </span>
                    </div>
                  </div>

                  <button className="btn-crear"
                    disabled={!formNumero || !formTipoId || procesandoNueva}
                    style={{
                      background: !formNumero || !formTipoId || procesandoNueva
                        ? 'rgba(212,175,106,0.2)'
                        : 'linear-gradient(135deg, #c9a84c, #d4af6a)',
                      opacity: !formNumero || !formTipoId || procesandoNueva ? 0.6 : 1,
                      cursor: !formNumero || !formTipoId || procesandoNueva ? 'not-allowed' : 'pointer',
                    }}
                    onClick={handleCrearHabitacion}>
                    {procesandoNueva ? 'Creando habitación...' : 'Crear habitación'}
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

export default Habitaciones