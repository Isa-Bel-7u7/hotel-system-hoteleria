import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getMisReservas, getMisNotificaciones, marcarNotificacionLeida, getHabitacionesDisponibles } from '../../services/api'

const estadoReservaConfig: Record<string, { bg: string; text: string; label: string }> = {
  pendiente:   { bg: 'rgba(212,175,106,0.12)', text: '#d4af6a', label: 'Pendiente'  },
  confirmada:  { bg: 'rgba(82,201,122,0.12)',  text: '#52c97a', label: 'Confirmada' },
  en_estadia:  { bg: 'rgba(106,184,212,0.12)', text: '#6ab8d4', label: 'En estadía' },
  finalizada:  { bg: 'rgba(150,150,160,0.12)', text: '#9696a0', label: 'Finalizada' },
  cancelada:   { bg: 'rgba(212,100,100,0.12)', text: '#d46464', label: 'Cancelada'  },
}

type Reserva = {
  reserva_id: string
  codigo_reserva: string
  fecha_entrada: string
  fecha_salida: string
  estado: string
  total_estimado: number
  habitacion_numero: string
  tipo_habitacion: string
  noches: number
  cantidad_adultos: number
  cantidad_ninos: number
}

type Notificacion = {
  id: string
  titulo: string
  mensaje: string
  tipo: string
  leida: boolean
  created_at: string
}

type Habitacion = {
  id: string
  numero: string
  nombre_tipo: string
  descripcion: string
  capacidad_adultos: number
  precio_base: number
  numero_camas: number
  tipo_cama: string
  servicios?: string
}

const tipoNotifIcon: Record<string, string> = {
  reserva:  '📅',
  pago:     '💳',
  sistema:  '🔔',
  checkin:  '✓',
  checkout: '↗',
}

const imagenesHabitacion: Record<string, string> = {
  'Suite':        'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80',
  'Familiar':     'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  'Matrimonial':  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80',
  'Doble':        'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=600&q=80',
  'Individual':   'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
}

const InicioCliente = () => {
  const { perfil, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [notifAbiertas, setNotifAbiertas] = useState(false)
  const [seccion, setSeccion] = useState<'inicio' | 'habitaciones' | 'reservas' | 'notificaciones' | 'perfil'>('inicio')
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
  const [habitaciones, setHabitaciones] = useState<Habitacion[]>([])
  const [cargandoReservas, setCargandoReservas] = useState(true)
  const [cargandoNotif, setCargandoNotif] = useState(true)
  const [cargandoHabs, setCargandoHabs] = useState(false)
  const [fechaEntrada, setFechaEntrada] = useState('')
  const [fechaSalida, setFechaSalida] = useState('')
  const [adultos, setAdultos] = useState(1)
  const [ninos, setNinos] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    cargarDatos()
    return () => clearTimeout(t)
  }, [])

  const cargarDatos = async () => {
    try {
      const [reservasData, notifData] = await Promise.all([
        getMisReservas(),
        getMisNotificaciones(),
      ])
      setReservas(reservasData as Reserva[])
      setNotificaciones(notifData as Notificacion[])
    } catch (err) {
      console.error(err)
    } finally {
      setCargandoReservas(false)
      setCargandoNotif(false)
    }
  }

  const buscarHabitaciones = async () => {
    if (!fechaEntrada || !fechaSalida) return
    try {
      setCargandoHabs(true)
      setSeccion('habitaciones')
      const data = await getHabitacionesDisponibles(fechaEntrada, fechaSalida)
      setHabitaciones(data as Habitacion[])
    } catch (err) {
      console.error(err)
    } finally {
      setCargandoHabs(false)
    }
  }

  const handleMarcarLeida = async (id: string) => {
    try {
      await marcarNotificacionLeida(id)
      setNotificaciones((prev) =>
        prev.map((n) => n.id === id ? { ...n, leida: true } : n)
      )
    } catch (err) {
      console.error(err)
    }
  }

  const handleCerrarSesion = async () => {
    await cerrarSesion()
    navigate('/login')
  }

  const noLeidas = notificaciones.filter((n) => !n.leida).length
  const proximaReserva = reservas.find((r) => r.estado === 'confirmada' || r.estado === 'en_estadia')

  const getImagenHab = (tipo: string) =>
    imagenesHabitacion[tipo] ??
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80'

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Montserrat:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .cli-root { min-height: 100vh; background: #0a0a0c; font-family: 'Montserrat', sans-serif; color: #f0ece4; }
        .cli-nav { position: sticky; top: 0; z-index: 100; height: 64px; background: rgba(10,10,12,0.9); backdrop-filter: blur(16px); border-bottom: 1px solid rgba(212,175,106,0.1); display: flex; align-items: center; padding: 0 28px; gap: 20px; }
        .cli-nav-logo { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; font-weight: 400; color: #d4af6a; letter-spacing: 0.15em; cursor: pointer; white-space: nowrap; }
        .cli-nav-links { display: flex; gap: 4px; flex: 1; justify-content: center; }
        @media (max-width: 700px) { .cli-nav-links { display: none; } }
        .cli-nav-link { padding: 8px 14px; border-radius: 8px; font-size: 0.75rem; font-weight: 400; color: rgba(240,236,228,0.5); cursor: pointer; transition: all 0.2s; letter-spacing: 0.04em; border: none; background: transparent; font-family: 'Montserrat', sans-serif; }
        .cli-nav-link:hover { color: #f0ece4; background: rgba(255,255,255,0.04); }
        .cli-nav-link.activo { color: #d4af6a; background: rgba(212,175,106,0.1); }
        .cli-nav-right { display: flex; align-items: center; gap: 10px; margin-left: auto; }
        .notif-btn { width: 36px; height: 36px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(212,175,106,0.15); display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative; transition: background 0.2s; }
        .notif-btn:hover { background: rgba(212,175,106,0.1); }
        .notif-badge { position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; background: #e05252; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 0.6rem; font-weight: 700; color: #fff; border: 2px solid #0a0a0c; padding: 0 3px; }
        .cli-avatar { width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(135deg, #1a1a2e, #2a2a4e); border: 1.5px solid rgba(212,175,106,0.4); display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 600; color: #d4af6a; cursor: pointer; transition: border-color 0.2s; }
        .cli-avatar:hover { border-color: #d4af6a; }
        .mobile-menu-btn { display: none; width: 36px; height: 36px; border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; background: rgba(255,255,255,0.04); align-items: center; justify-content: center; cursor: pointer; flex-direction: column; gap: 4px; }
        @media (max-width: 700px) { .mobile-menu-btn { display: flex; } }
        .mobile-menu-line { display: block; width: 16px; height: 1.5px; background: rgba(240,236,228,0.6); border-radius: 2px; }
        .mobile-menu { position: fixed; top: 64px; left: 0; right: 0; background: #0f0f12; border-bottom: 1px solid rgba(212,175,106,0.1); padding: 12px 16px; z-index: 90; display: flex; flex-direction: column; gap: 4px; }
        .hero { position: relative; min-height: 520px; display: flex; align-items: center; overflow: hidden; }
        .hero-bg { position: absolute; inset: 0; background: linear-gradient(135deg, rgba(10,10,12,0.85) 0%, rgba(10,10,12,0.5) 50%, rgba(10,10,12,0.8) 100%), url('https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1400&q=80') center/cover no-repeat; transform: ${visible ? 'scale(1)' : 'scale(1.05)'}; transition: transform 2s cubic-bezier(0.16,1,0.3,1); }
        .hero-content { position: relative; z-index: 2; padding: 60px 40px; max-width: 680px; opacity: ${visible ? '1' : '0'}; transform: translateY(${visible ? '0' : '24px'}); transition: all 1s cubic-bezier(0.16,1,0.3,1) 0.3s; }
        .hero-eyebrow { font-size: 0.68rem; font-weight: 500; letter-spacing: 0.22em; text-transform: uppercase; color: #d4af6a; margin-bottom: 16px; display: flex; align-items: center; gap: 10px; }
        .hero-eyebrow::before { content: ''; display: inline-block; width: 24px; height: 1px; background: #d4af6a; }
        .hero-title { font-family: 'Cormorant Garamond', serif; font-size: clamp(2.4rem, 5vw, 3.8rem); font-weight: 300; line-height: 1.1; color: #f0ece4; margin-bottom: 16px; }
        .hero-title em { font-style: italic; color: #d4af6a; }
        .hero-sub { font-size: 0.85rem; font-weight: 300; color: rgba(240,236,228,0.55); line-height: 1.6; margin-bottom: 32px; }
        .buscador { background: rgba(15,15,18,0.9); backdrop-filter: blur(12px); border: 1px solid rgba(212,175,106,0.2); border-radius: 14px; padding: 20px 24px; display: flex; gap: 16px; align-items: flex-end; flex-wrap: wrap; }
        .buscador-field { display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 120px; }
        .buscador-field label { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(240,236,228,0.35); }
        .buscador-input { background: rgba(255,255,255,0.05); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 10px 12px; font-family: 'Montserrat', sans-serif; font-size: 0.82rem; font-weight: 300; color: #f0ece4; outline: none; transition: border-color 0.3s; width: 100%; }
        .buscador-input:focus { border-color: rgba(212,175,106,0.5); }
        .buscador-input-num { background: rgba(255,255,255,0.05); border: 1px solid rgba(212,175,106,0.2); border-radius: 8px; padding: 10px 12px; font-family: 'Montserrat', sans-serif; font-size: 0.82rem; color: #f0ece4; outline: none; width: 100%; transition: border-color 0.3s; }
        .btn-buscar { padding: 12px 24px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; border-radius: 8px; font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase; color: #0a0a0a; cursor: pointer; transition: opacity 0.2s, transform 0.15s; white-space: nowrap; }
        .btn-buscar:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .btn-buscar:disabled { opacity: 0.4; cursor: not-allowed; }
        .cli-main { padding: 48px 28px; max-width: 1200px; margin: 0 auto; }
        .proxima-reserva { background: linear-gradient(135deg, rgba(212,175,106,0.08) 0%, rgba(212,175,106,0.03) 100%); border: 1px solid rgba(212,175,106,0.2); border-radius: 16px; padding: 24px 28px; margin-bottom: 48px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
        .proxima-left { display: flex; align-items: center; gap: 20px; }
        .proxima-icon { width: 52px; height: 52px; border-radius: 12px; background: rgba(212,175,106,0.12); border: 1px solid rgba(212,175,106,0.25); display: flex; align-items: center; justify-content: center; font-size: 1.3rem; flex-shrink: 0; }
        .proxima-eyebrow { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: #d4af6a; margin-bottom: 4px; }
        .proxima-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #f0ece4; font-weight: 400; }
        .proxima-detalle { font-size: 0.75rem; color: rgba(240,236,228,0.45); margin-top: 2px; }
        .proxima-right { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
        .proxima-stat { text-align: center; padding: 10px 16px; background: rgba(255,255,255,0.04); border-radius: 10px; border: 1px solid rgba(255,255,255,0.06); }
        .proxima-stat-val { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: #d4af6a; line-height: 1; }
        .proxima-stat-label { font-size: 0.6rem; color: rgba(240,236,228,0.3); letter-spacing: 0.08em; margin-top: 2px; }
        .seccion-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .seccion-eyebrow { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: #d4af6a; margin-bottom: 4px; }
        .seccion-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 300; color: #f0ece4; }
        .btn-ver-todo { font-size: 0.72rem; font-weight: 500; color: rgba(240,236,228,0.4); background: none; border: none; cursor: pointer; font-family: 'Montserrat', sans-serif; letter-spacing: 0.06em; transition: color 0.2s; padding: 6px 12px; border-radius: 6px; }
        .btn-ver-todo:hover { color: #d4af6a; }
        .hab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-bottom: 56px; }
        .hab-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 14px; overflow: hidden; cursor: pointer; transition: all 0.3s; }
        .hab-card:hover { border-color: rgba(212,175,106,0.3); transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.3); }
        .hab-img-wrap { overflow: hidden; position: relative; height: 180px; }
        .hab-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s; }
        .hab-card:hover .hab-img { transform: scale(1.04); }
        .hab-tipo-badge { position: absolute; top: 12px; left: 12px; background: rgba(10,10,12,0.75); backdrop-filter: blur(8px); border: 1px solid rgba(212,175,106,0.3); padding: 4px 10px; border-radius: 20px; font-size: 0.62rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #d4af6a; }
        .hab-body { padding: 18px 20px; }
        .hab-nombre { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 400; color: #f0ece4; margin-bottom: 6px; }
        .hab-desc { font-size: 0.75rem; color: rgba(240,236,228,0.45); line-height: 1.5; margin-bottom: 14px; }
        .hab-footer { display: flex; align-items: center; justify-content: space-between; }
        .hab-precio { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #d4af6a; }
        .hab-precio span { font-size: 0.65rem; font-family: 'Montserrat', sans-serif; color: rgba(240,236,228,0.3); font-weight: 300; }
        .hab-cap { font-size: 0.68rem; color: rgba(240,236,228,0.35); }
        .btn-reservar { padding: 8px 16px; background: linear-gradient(135deg, #c9a84c, #d4af6a); border: none; border-radius: 6px; font-family: 'Montserrat', sans-serif; font-size: 0.65rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0a0a; cursor: pointer; transition: opacity 0.2s; }
        .btn-reservar:hover { opacity: 0.85; }
        .reservas-lista { display: flex; flex-direction: column; gap: 12px; margin-bottom: 56px; }
        .res-card { background: #13131a; border: 1px solid rgba(212,175,106,0.08); border-radius: 12px; padding: 18px 20px; display: flex; align-items: center; gap: 16px; transition: all 0.2s; flex-wrap: wrap; }
        .res-card:hover { border-color: rgba(212,175,106,0.2); background: rgba(212,175,106,0.03); }
        .res-numero { font-family: 'Cormorant Garamond', serif; font-size: 2rem; color: #d4af6a; font-weight: 300; line-height: 1; min-width: 48px; text-align: center; }
        .res-info { flex: 1; min-width: 160px; }
        .res-codigo { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.08em; color: rgba(240,236,228,0.4); margin-bottom: 3px; }
        .res-tipo { font-size: 0.88rem; font-weight: 500; color: #f0ece4; margin-bottom: 3px; }
        .res-fechas { font-size: 0.72rem; color: rgba(240,236,228,0.35); }
        .res-right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
        .res-total { font-family: 'Cormorant Garamond', serif; font-size: 1.2rem; color: #d4af6a; }
        .pill-small { display: inline-block; font-size: 0.58rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 9px; border-radius: 20px; }
        .notif-overlay { position: fixed; inset: 0; z-index: 150; background: rgba(0,0,0,0.4); backdrop-filter: blur(2px); animation: fadeIn 0.2s; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .notif-panel { position: fixed; top: 0; right: 0; bottom: 0; width: 340px; background: #0f0f12; border-left: 1px solid rgba(212,175,106,0.15); z-index: 160; display: flex; flex-direction: column; animation: slideLeft 0.3s cubic-bezier(0.16,1,0.3,1); }
        @keyframes slideLeft { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .notif-panel-header { padding: 20px 20px 16px; border-bottom: 1px solid rgba(212,175,106,0.08); display: flex; align-items: center; justify-content: space-between; }
        .notif-panel-titulo { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #d4af6a; font-weight: 300; }
        .notif-panel-close { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: rgba(240,236,228,0.5); font-size: 0.9rem; }
        .notif-panel-body { flex: 1; overflow-y: auto; padding: 12px; }
        .notif-item { display: flex; gap: 12px; padding: 12px; border-radius: 8px; margin-bottom: 8px; border: 1px solid; transition: all 0.2s; cursor: pointer; }
        .notif-item.no-leida { background: rgba(212,175,106,0.05); border-color: rgba(212,175,106,0.15); }
        .notif-item.leida { background: rgba(255,255,255,0.02); border-color: rgba(255,255,255,0.04); }
        .notif-item:hover { border-color: rgba(212,175,106,0.25); }
        .notif-icon { width: 34px; height: 34px; border-radius: 8px; background: rgba(212,175,106,0.1); display: flex; align-items: center; justify-content: center; font-size: 0.9rem; flex-shrink: 0; }
        .notif-titulo { font-size: 0.78rem; font-weight: 500; color: #f0ece4; margin-bottom: 3px; }
        .notif-msg { font-size: 0.7rem; color: rgba(240,236,228,0.45); line-height: 1.4; margin-bottom: 4px; }
        .notif-fecha { font-size: 0.62rem; color: rgba(240,236,228,0.25); }
        .notif-dot { width: 7px; height: 7px; border-radius: 50%; background: #d4af6a; flex-shrink: 0; margin-top: 4px; }
        .perfil-card { background: #13131a; border: 1px solid rgba(212,175,106,0.1); border-radius: 16px; padding: 32px; max-width: 500px; margin: 0 auto; }
        .perfil-avatar { width: 72px; height: 72px; border-radius: 50%; background: linear-gradient(135deg, #1a1a2e, #2a2a4e); border: 2px solid rgba(212,175,106,0.4); display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 600; color: #d4af6a; margin: 0 auto 20px; }
        .perfil-nombre { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; color: #f0ece4; text-align: center; margin-bottom: 4px; }
        .perfil-rol { font-size: 0.7rem; color: #d4af6a; text-align: center; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 24px; }
        .perfil-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .perfil-field label { font-size: 0.6rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(240,236,228,0.3); display: block; margin-bottom: 4px; }
        .perfil-field span { font-size: 0.82rem; color: #f0ece4; }
        .perfil-field.full { grid-column: 1 / -1; }
        .btn-logout-cli { width: 100%; margin-top: 20px; padding: 12px; border-radius: 8px; background: rgba(220,60,60,0.08); border: 1px solid rgba(220,60,60,0.2); font-family: 'Montserrat', sans-serif; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(240,100,100,0.8); cursor: pointer; transition: all 0.2s; }
        .btn-logout-cli:hover { background: rgba(220,60,60,0.15); }
        .skeleton { background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        .empty-state { padding: 48px; text-align: center; color: rgba(240,236,228,0.25); font-size: 0.85rem; background: #13131a; border: 1px solid rgba(212,175,106,0.08); border-radius: 12px; }
        .cli-footer { border-top: 1px solid rgba(212,175,106,0.08); padding: 28px; text-align: center; }
        .cli-footer-logo { font-family: 'Cormorant Garamond', serif; font-size: 1.2rem; color: #d4af6a; letter-spacing: 0.15em; margin-bottom: 8px; }
        .cli-footer-text { font-size: 0.68rem; color: rgba(240,236,228,0.2); letter-spacing: 0.06em; }
      `}</style>

      <div className="cli-root">
        {/* NAV */}
        <nav className="cli-nav">
          <div className="cli-nav-logo" onClick={() => setSeccion('inicio')}>
            Grand Hôtel
          </div>
          <div className="cli-nav-links">
            {[
              { key: 'inicio',         label: 'Inicio'         },
              { key: 'habitaciones',   label: 'Habitaciones'   },
              { key: 'reservas',       label: 'Mis reservas'   },
              { key: 'notificaciones', label: 'Notificaciones' },
              { key: 'perfil',         label: 'Perfil'         },
            ].map((item) => (
              <button key={item.key}
                className={`cli-nav-link ${seccion === item.key ? 'activo' : ''}`}
                onClick={() => setSeccion(item.key as typeof seccion)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="cli-nav-right">
            <div className="mobile-menu-btn" onClick={() => setMenuAbierto(!menuAbierto)}>
              <span className="mobile-menu-line" />
              <span className="mobile-menu-line" />
              <span className="mobile-menu-line" />
            </div>
            <div className="notif-btn" onClick={() => setNotifAbiertas(true)}>
              <span style={{ fontSize: '0.9rem' }}>🔔</span>
              {noLeidas > 0 && <div className="notif-badge">{noLeidas}</div>}
            </div>
            <div className="cli-avatar" onClick={() => setSeccion('perfil')}>
              {perfil?.nombre_completo?.charAt(0).toUpperCase() ?? 'C'}
            </div>
          </div>
        </nav>

        {menuAbierto && (
          <div className="mobile-menu">
            {[
              { key: 'inicio',         label: 'Inicio'         },
              { key: 'habitaciones',   label: 'Habitaciones'   },
              { key: 'reservas',       label: 'Mis reservas'   },
              { key: 'notificaciones', label: 'Notificaciones' },
              { key: 'perfil',         label: 'Perfil'         },
            ].map((item) => (
              <button key={item.key}
                className={`cli-nav-link ${seccion === item.key ? 'activo' : ''}`}
                style={{ textAlign: 'left' }}
                onClick={() => { setSeccion(item.key as typeof seccion); setMenuAbierto(false) }}>
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* INICIO */}
        {seccion === 'inicio' && (
          <>
            <div className="hero">
              <div className="hero-bg" />
              <div className="hero-content">
                <div className="hero-eyebrow">
                  Bienvenido, {perfil?.nombre_completo?.split(' ')[0] ?? 'huésped'}
                </div>
                <h1 className="hero-title">
                  Tu próxima estadía<br /><em>perfecta</em> te espera
                </h1>
                <p className="hero-sub">
                  Descubre nuestras habitaciones, realiza reservas y gestiona tu estadía de forma rápida y sencilla.
                </p>
                <div className="buscador">
                  <div className="buscador-field">
                    <label>Fecha entrada</label>
                    <input type="date" className="buscador-input"
                      value={fechaEntrada} onChange={(e) => setFechaEntrada(e.target.value)} />
                  </div>
                  <div className="buscador-field">
                    <label>Fecha salida</label>
                    <input type="date" className="buscador-input"
                      value={fechaSalida} onChange={(e) => setFechaSalida(e.target.value)} />
                  </div>
                  <div className="buscador-field" style={{ maxWidth: 80 }}>
                    <label>Adultos</label>
                    <input type="number" className="buscador-input-num"
                      value={adultos} min={1} max={10}
                      onChange={(e) => setAdultos(Number(e.target.value))} />
                  </div>
                  <div className="buscador-field" style={{ maxWidth: 80 }}>
                    <label>Niños</label>
                    <input type="number" className="buscador-input-num"
                      value={ninos} min={0} max={10}
                      onChange={(e) => setNinos(Number(e.target.value))} />
                  </div>
                  <button className="btn-buscar"
                    disabled={!fechaEntrada || !fechaSalida}
                    onClick={buscarHabitaciones}>
                    Buscar disponibilidad
                  </button>
                </div>
              </div>
            </div>

            <div className="cli-main">
              {/* Próxima reserva */}
              {!cargandoReservas && proximaReserva && (
                <div className="proxima-reserva">
                  <div className="proxima-left">
                    <div className="proxima-icon">📅</div>
                    <div>
                      <div className="proxima-eyebrow">Tu próxima reserva</div>
                      <div className="proxima-titulo">
                        Hab. {proximaReserva.habitacion_numero} — {proximaReserva.tipo_habitacion}
                      </div>
                      <div className="proxima-detalle">
                        {proximaReserva.codigo_reserva} · {proximaReserva.fecha_entrada} → {proximaReserva.fecha_salida}
                      </div>
                    </div>
                  </div>
                  <div className="proxima-right">
                    <div className="proxima-stat">
                      <div className="proxima-stat-val">{proximaReserva.noches}</div>
                      <div className="proxima-stat-label">Noches</div>
                    </div>
                    <div className="proxima-stat">
                      <div className="proxima-stat-val" style={{ fontSize: '1.1rem' }}>
                        Bs. {proximaReserva.total_estimado}
                      </div>
                      <div className="proxima-stat-label">Total</div>
                    </div>
                    <button className="btn-buscar" onClick={() => setSeccion('reservas')}>
                      Ver detalles
                    </button>
                  </div>
                </div>
              )}

              {/* Habitaciones destacadas */}
              <div>
                <div className="seccion-header">
                  <div>
                    <div className="seccion-eyebrow">Disponibles ahora</div>
                    <div className="seccion-titulo">Nuestras habitaciones</div>
                  </div>
                  <button className="btn-ver-todo" onClick={() => setSeccion('habitaciones')}>
                    Ver todas →
                  </button>
                </div>
                <div className="hab-grid">
                  {[
                    { tipo: 'Suite',       precio: 450, cap: 2, desc: 'Habitación premium con vista panorámica y servicios de lujo.' },
                    { tipo: 'Familiar',    precio: 280, cap: 4, desc: 'Amplia habitación ideal para familias con espacio extra.' },
                    { tipo: 'Matrimonial', precio: 200, cap: 2, desc: 'Habitación romántica con cama matrimonial y decoración elegante.' },
                  ].map((h) => (
                    <div key={h.tipo} className="hab-card">
                      <div className="hab-img-wrap">
                        <img src={getImagenHab(h.tipo)} alt={h.tipo} className="hab-img" />
                        <div className="hab-tipo-badge">{h.tipo}</div>
                      </div>
                      <div className="hab-body">
                        <div className="hab-nombre">{h.tipo}</div>
                        <div className="hab-desc">{h.desc}</div>
                        <div className="hab-footer">
                          <div>
                            <div className="hab-precio">
                              Bs. {h.precio} <span>/ noche</span>
                            </div>
                            <div className="hab-cap">👥 hasta {h.cap} personas</div>
                          </div>
                          <button className="btn-reservar"
                            onClick={() => setSeccion('habitaciones')}>
                            Ver disponibilidad
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* HABITACIONES */}
        {seccion === 'habitaciones' && (
          <div className="cli-main">
            <div className="seccion-header" style={{ marginBottom: 32 }}>
              <div>
                <div className="seccion-eyebrow">Catálogo</div>
                <div className="seccion-titulo">Habitaciones disponibles</div>
              </div>
            </div>

            <div style={{ background: '#13131a', border: '1px solid rgba(212,175,106,0.15)', borderRadius: 12, padding: '20px 24px', marginBottom: 32 }}>
              <div style={{ fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(240,236,228,0.35)', marginBottom: 14 }}>
                Buscar disponibilidad
              </div>
              <div className="buscador" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                <div className="buscador-field">
                  <label>Fecha entrada</label>
                  <input type="date" className="buscador-input"
                    value={fechaEntrada} onChange={(e) => setFechaEntrada(e.target.value)} />
                </div>
                <div className="buscador-field">
                  <label>Fecha salida</label>
                  <input type="date" className="buscador-input"
                    value={fechaSalida} onChange={(e) => setFechaSalida(e.target.value)} />
                </div>
                <div className="buscador-field" style={{ maxWidth: 80 }}>
                  <label>Adultos</label>
                  <input type="number" className="buscador-input-num"
                    value={adultos} min={1} onChange={(e) => setAdultos(Number(e.target.value))} />
                </div>
                <div className="buscador-field" style={{ maxWidth: 80 }}>
                  <label>Niños</label>
                  <input type="number" className="buscador-input-num"
                    value={ninos} min={0} onChange={(e) => setNinos(Number(e.target.value))} />
                </div>
                <button className="btn-buscar"
                  disabled={!fechaEntrada || !fechaSalida || cargandoHabs}
                  onClick={buscarHabitaciones}>
                  {cargandoHabs ? 'Buscando...' : 'Verificar disponibilidad'}
                </button>
              </div>
            </div>

            {cargandoHabs ? (
              <div className="hab-grid">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 320 }} />
                ))}
              </div>
            ) : habitaciones.length === 0 ? (
              <div className="empty-state">
                {fechaEntrada && fechaSalida
                  ? 'No hay habitaciones disponibles para las fechas seleccionadas'
                  : 'Selecciona fechas para ver habitaciones disponibles'}
              </div>
            ) : (
              <div className="hab-grid">
                {habitaciones.map((h) => (
                  <div key={h.id} className="hab-card">
                    <div className="hab-img-wrap">
                      <img src={getImagenHab(h.nombre_tipo)} alt={h.nombre_tipo} className="hab-img" />
                      <div className="hab-tipo-badge">{h.nombre_tipo}</div>
                    </div>
                    <div className="hab-body">
                      <div className="hab-nombre">Habitación {h.numero}</div>
                      <div className="hab-desc">
                        {h.descripcion || `${h.nombre_tipo} · ${h.numero_camas} cama(s) ${h.tipo_cama}`}
                      </div>
                      <div className="hab-footer">
                        <div>
                          <div className="hab-precio">
                            Bs. {h.precio_base} <span>/ noche</span>
                          </div>
                          <div className="hab-cap">👥 hasta {h.capacidad_adultos} adultos</div>
                        </div>
                        <button className="btn-reservar">Reservar</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MIS RESERVAS */}
        {seccion === 'reservas' && (
          <div className="cli-main">
            <div className="seccion-header" style={{ marginBottom: 28 }}>
              <div>
                <div className="seccion-eyebrow">Mi historial</div>
                <div className="seccion-titulo">Mis reservas</div>
              </div>
            </div>
            {cargandoReservas ? (
              <div className="reservas-lista">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 88 }} />
                ))}
              </div>
            ) : reservas.length === 0 ? (
              <div className="empty-state">No tienes reservas registradas aún</div>
            ) : (
              <div className="reservas-lista">
                {reservas.map((r) => {
                  const ec = estadoReservaConfig[r.estado] ?? estadoReservaConfig.pendiente
                  return (
                    <div key={r.reserva_id} className="res-card">
                      <div className="res-numero">{r.habitacion_numero}</div>
                      <div className="res-info">
                        <div className="res-codigo">{r.codigo_reserva}</div>
                        <div className="res-tipo">
                          Hab. {r.habitacion_numero} — {r.tipo_habitacion}
                        </div>
                        <div className="res-fechas">
                          {r.fecha_entrada} → {r.fecha_salida} · {r.noches} noches
                        </div>
                      </div>
                      <div className="res-right">
                        <div className="res-total">Bs. {r.total_estimado}</div>
                        <span className="pill-small"
                          style={{ background: ec.bg, color: ec.text }}>
                          {ec.label}
                        </span>
                        {r.estado === 'confirmada' && (
                          <button className="btn-reservar"
                            style={{ fontSize: '0.6rem', padding: '5px 10px' }}>
                            Pre check-in
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* NOTIFICACIONES */}
        {seccion === 'notificaciones' && (
          <div className="cli-main">
            <div className="seccion-header" style={{ marginBottom: 24 }}>
              <div>
                <div className="seccion-eyebrow">Centro de mensajes</div>
                <div className="seccion-titulo">Notificaciones</div>
              </div>
              {noLeidas > 0 && (
                <span style={{ fontSize: '0.68rem', background: 'rgba(212,175,106,0.12)', color: '#d4af6a', padding: '4px 12px', borderRadius: 20 }}>
                  {noLeidas} sin leer
                </span>
              )}
            </div>
            {cargandoNotif ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 600 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 80 }} />
                ))}
              </div>
            ) : notificaciones.length === 0 ? (
              <div className="empty-state">No tienes notificaciones</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 600 }}>
                {notificaciones.map((n) => (
                  <div key={n.id}
                    className={`notif-item ${n.leida ? 'leida' : 'no-leida'}`}
                    onClick={() => !n.leida && handleMarcarLeida(n.id)}>
                    <div className="notif-icon">
                      {tipoNotifIcon[n.tipo] ?? '🔔'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="notif-titulo">{n.titulo}</div>
                      <div className="notif-msg">{n.mensaje}</div>
                      <div className="notif-fecha">
                        {n.created_at
                          ? new Date(n.created_at).toLocaleString('es-BO')
                          : '—'}
                      </div>
                    </div>
                    {!n.leida && <div className="notif-dot" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PERFIL */}
        {seccion === 'perfil' && (
          <div className="cli-main">
            <div className="seccion-header" style={{ marginBottom: 28 }}>
              <div>
                <div className="seccion-eyebrow">Mi cuenta</div>
                <div className="seccion-titulo">Perfil</div>
              </div>
            </div>
            <div className="perfil-card">
              <div className="perfil-avatar">
                {perfil?.nombre_completo?.charAt(0).toUpperCase() ?? 'C'}
              </div>
              <div className="perfil-nombre">{perfil?.nombre_completo ?? 'Cliente'}</div>
              <div className="perfil-rol">{perfil?.rol ?? 'Cliente'}</div>
              <div className="perfil-grid">
                <div className="perfil-field full">
                  <label>Correo electrónico</label>
                  <span>{perfil?.correo ?? '—'}</span>
                </div>
                <div className="perfil-field">
                  <label>Teléfono</label>
                  <span>{perfil?.telefono ?? '—'}</span>
                </div>
                <div className="perfil-field">
                  <label>Documento</label>
                  <span>{perfil?.numero_documento ?? '—'}</span>
                </div>
                <div className="perfil-field">
                  <label>Nacionalidad</label>
                  <span>{perfil?.nacionalidad ?? '—'}</span>
                </div>
                <div className="perfil-field">
                  <label>Ciudad</label>
                  <span>{perfil?.ciudad ?? '—'}</span>
                </div>
                <div className="perfil-field">
                  <label>País</label>
                  <span>{perfil?.pais ?? '—'}</span>
                </div>
              </div>
              <button className="btn-logout-cli" onClick={handleCerrarSesion}>
                Cerrar sesión
              </button>
            </div>
          </div>
        )}

        <footer className="cli-footer">
          <div className="cli-footer-logo">Grand Hôtel</div>
          <div className="cli-footer-text">
            © 2026 — Sistema integral de gestión de alojamiento hotelero
          </div>
        </footer>
      </div>

      {/* PANEL NOTIFICACIONES */}
      {notifAbiertas && (
        <div>
          <div className="notif-overlay" onClick={() => setNotifAbiertas(false)} />
          <div className="notif-panel">
            <div className="notif-panel-header">
              <div className="notif-panel-titulo">Notificaciones</div>
              <div className="notif-panel-close" onClick={() => setNotifAbiertas(false)}>✕</div>
            </div>
            <div className="notif-panel-body">
              {notificaciones.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'rgba(240,236,228,0.2)', fontSize: '0.8rem' }}>
                  Sin notificaciones
                </div>
              ) : (
                notificaciones.map((n) => (
                  <div key={n.id}
                    className={`notif-item ${n.leida ? 'leida' : 'no-leida'}`}
                    onClick={() => !n.leida && handleMarcarLeida(n.id)}>
                    <div className="notif-icon">{tipoNotifIcon[n.tipo] ?? '🔔'}</div>
                    <div style={{ flex: 1 }}>
                      <div className="notif-titulo">{n.titulo}</div>
                      <div className="notif-msg">{n.mensaje}</div>
                      <div className="notif-fecha">
                        {n.created_at
                          ? new Date(n.created_at).toLocaleString('es-BO')
                          : '—'}
                      </div>
                    </div>
                    {!n.leida && <div className="notif-dot" />}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default InicioCliente