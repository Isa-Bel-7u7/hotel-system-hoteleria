import { supabase } from './supabase'

// ── DASHBOARD ─────────────────────────────────────
export const getResumenAdmin = async () => {
  const { data, error } = await supabase.rpc('rpc_resumen_admin')
  if (error) throw error
  return data?.[0] ?? null
}

// ── RESERVAS ──────────────────────────────────────
export const getReservas = async () => {
  const { data, error } = await supabase
    .from('vista_resumen_reservas')
    .select('*')
    .order('fecha_entrada', { ascending: false })
  if (error) throw error
  return data ?? []
}

export const confirmarReserva = async (reservaId: string) => {
  const { data, error } = await supabase
    .from('reservas')
    .update({ estado: 'confirmada' })
    .eq('id', reservaId)
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

export const cancelarReserva = async (reservaId: string, motivo: string) => {
  const { data, error } = await supabase.rpc('rpc_cancelar_reserva', {
    p_reserva_id: reservaId,
    p_motivo: motivo,
  })
  if (error) throw error
  return data?.[0] ?? null
}

// ── HABITACIONES ──────────────────────────────────
export const getHabitaciones = async () => {
  const { data, error } = await supabase
    .from('habitaciones')
    .select('*')
    .order('numero')
  if (error) throw error
  return data ?? []
}

export const actualizarEstadoHabitacion = async (
  habitacionId: string,
  estado: string
) => {
  const { data, error } = await supabase
    .from('habitaciones')
    .update({ estado })
    .eq('id', habitacionId)
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

export const getHabitacionesDisponibles = async (
  fechaEntrada: string,
  fechaSalida: string
) => {
  const { data, error } = await supabase.rpc('rpc_habitaciones_disponibles', {
    p_fecha_entrada: fechaEntrada,
    p_fecha_salida: fechaSalida,
  })
  if (error) throw error
  return data ?? []
}

// ── CHECK-IN ──────────────────────────────────────
export const getReservasParaCheckin = async () => {
  const hoy = new Date().toISOString().split('T')[0]
  const { data, error } = await supabase
    .from('reservas')
    .select(`
      id, codigo_reserva, fecha_entrada, fecha_salida,
      cantidad_adultos, cantidad_ninos, estado, total_estimado,
      clientes (
        id, tipo_documento, numero_documento, nacionalidad,
        usuarios ( nombre_completo, correo, telefono )
      ),
      detalle_reserva (
        id, estado, precio_noche, noches, subtotal,
        habitaciones (
          id, numero, piso, estado,
          tipos_habitacion ( nombre )
        )
      ),
      pre_checkin ( id, estado, hora_estimada_llegada )
    `)
    .in('estado', ['confirmada', 'pendiente'])
    .eq('fecha_entrada', hoy)
    .order('fecha_entrada')
  if (error) throw error
  return data ?? []
}

export const getPersonalActual = async () => {
  const { data, error } = await supabase
    .from('personal')
    .select('id, cargo, usuarios ( nombre_completo )')
    .eq('estado', 'activo')
  if (error) throw error
  return data ?? []
}

export const registrarCheckin = async (params: {
  reservaId: string
  clienteId: string
  recepcionistaId: string
  observaciones: string
}) => {
  const { data, error } = await supabase
    .from('checkin')
    .insert({
      reserva_id: params.reservaId,
      cliente_id: params.clienteId,
      recepcionista_id: params.recepcionistaId,
      estado: 'realizado',
      observaciones: params.observaciones,
    })
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

// ── CHECK-OUT ─────────────────────────────────────
export const getReservasEnEstadia = async () => {
  const { data, error } = await supabase
    .from('reservas')
    .select(`
      id, codigo_reserva, fecha_entrada, fecha_salida,
      cantidad_adultos, cantidad_ninos, estado, total_estimado,
      clientes (
        id, tipo_documento, numero_documento,
        usuarios ( nombre_completo, correo, telefono )
      ),
      detalle_reserva (
        id, estado, precio_noche, noches, subtotal,
        habitaciones (
          id, numero, piso,
          tipos_habitacion ( nombre )
        )
      ),
      pagos ( id, monto, estado, tipo_pago ),
      checkin ( id )
    `)
    .eq('estado', 'en_estadia')
    .order('fecha_salida')
  if (error) throw error
  return data ?? []
}

export const registrarCheckout = async (params: {
  reservaId: string
  checkinId: string
  cajeroId: string
  cargosExtra: number
  descuento: number
  observaciones: string
}) => {
  const { data, error } = await supabase
    .from('checkout')
    .insert({
      reserva_id: params.reservaId,
      checkin_id: params.checkinId,
      cajero_id: params.cajeroId,
      cargos_extra: params.cargosExtra,
      descuento: params.descuento,
      estado: 'realizado',
      observaciones: params.observaciones,
    })
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

// ── HOUSEKEEPING ──────────────────────────────────
export const getTareasHousekeeping = async () => {
  const { data, error } = await supabase.rpc('rpc_tareas_housekeeping')
  if (error) throw error
  return data ?? []
}

export const actualizarHousekeeping = async (
  housekeepingId: string,
  estado: string,
  observaciones?: string
) => {
  const { data, error } = await supabase.rpc('rpc_actualizar_housekeeping', {
    p_housekeeping_id: housekeepingId,
    p_estado: estado,
    p_observaciones: observaciones ?? null,
  })
  if (error) throw error
  return data?.[0] ?? null
}

// ── PAGOS ─────────────────────────────────────────
export const getPagos = async () => {
  const { data, error } = await supabase
    .from('pagos')
    .select(`
      id, monto, moneda, tipo_pago, estado,
      referencia, fecha_pago, observaciones,
      reservas (
        id, codigo_reserva,
        clientes ( usuarios ( nombre_completo ) )
      ),
      metodos_pago ( nombre )
    `)
    .order('fecha_pago', { ascending: false })
  if (error) throw error
  return data ?? []
}

export const getMetodosPago = async () => {
  const { data, error } = await supabase
    .from('metodos_pago')
    .select('id, nombre')
    .eq('activo', true)
  if (error) throw error
  return data ?? []
}

export const getReservasConSaldo = async () => {
  const { data, error } = await supabase
    .from('reservas')
    .select(`
      id, codigo_reserva, total_estimado,
      clientes ( usuarios ( nombre_completo ) )
    `)
    .in('estado', ['pendiente', 'confirmada', 'en_estadia'])
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export const registrarPago = async (params: {
  reservaId: string
  metodoPagoId: string
  monto: number
  tipoPago: string
  referencia?: string
  observaciones?: string
}) => {
  const { data, error } = await supabase.rpc('rpc_registrar_pago', {
    p_reserva_id: params.reservaId,
    p_metodo_pago_id: params.metodoPagoId,
    p_monto: params.monto,
    p_tipo_pago: params.tipoPago,
    p_referencia: params.referencia ?? null,
    p_observaciones: params.observaciones ?? null,
  })
  if (error) throw error
  return data?.[0] ?? null
}

// ── INCIDENCIAS ───────────────────────────────────
export const getIncidencias = async () => {
  const { data, error } = await supabase
    .from('incidencias')
    .select(`
      id, tipo, titulo, descripcion, prioridad,
      estado, fecha_reporte, fecha_cierre, solucion,
      habitaciones ( numero ),
      reservas ( codigo_reserva ),
      reportado_por,
      asignado_a
    `)
    .order('fecha_reporte', { ascending: false })
  if (error) throw error
  return data ?? []
}

export const crearIncidencia = async (params: {
  habitacionId?: string
  reservaId?: string
  tipo: string
  titulo: string
  descripcion: string
  prioridad: string
  reportadoPor: string
}) => {
  const { data, error } = await supabase
    .from('incidencias')
    .insert({
      habitacion_id: params.habitacionId ?? null,
      reserva_id: params.reservaId ?? null,
      reportado_por: params.reportadoPor,
      tipo: params.tipo,
      titulo: params.titulo,
      descripcion: params.descripcion,
      prioridad: params.prioridad,
      estado: 'abierta',
    })
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

export const actualizarIncidencia = async (
  incidenciaId: string,
  estado: string,
  solucion?: string
) => {
  const updates: Record<string, unknown> = { estado }
  if (solucion) updates.solucion = solucion
  if (['resuelta', 'cerrada'].includes(estado)) {
    updates.fecha_cierre = new Date().toISOString()
  }
  const { data, error } = await supabase
    .from('incidencias')
    .update(updates)
    .eq('id', incidenciaId)
    .select()
  if (error) throw error
  return data?.[0] ?? null
}

// ── AUDITORÍA ─────────────────────────────────────
export const getAuditoria = async () => {
  const { data, error } = await supabase
    .from('auditoria')
    .select(`
      id, accion, tabla_afectada, descripcion,
      ip_origen, created_at,
      usuarios ( nombre_completo )
    `)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data ?? []
}

// ── CLIENTE ───────────────────────────────────────
export const getMisReservas = async () => {
  const { data, error } = await supabase.rpc('rpc_mis_reservas')
  if (error) throw error
  return data ?? []
}

export const getMisNotificaciones = async () => {
  const { data, error } = await supabase.rpc('rpc_mis_notificaciones')
  if (error) throw error
  return data ?? []
}

export const marcarNotificacionLeida = async (id: string) => {
  const { data, error } = await supabase.rpc('rpc_marcar_notificacion_leida', {
    p_notificacion_id: id,
  })
  if (error) throw error
  return data?.[0] ?? null
}

export const crearReservaCliente = async (params: {
  clienteId: string
  habitacionId: string
  fechaEntrada: string
  fechaSalida: string
  cantidadAdultos: number
  cantidadNinos: number
  origen: string
  observaciones?: string
}) => {
  const { data, error } = await supabase.rpc('rpc_crear_reserva_cliente', {
    p_cliente_id: params.clienteId,
    p_habitacion_id: params.habitacionId,
    p_fecha_entrada: params.fechaEntrada,
    p_fecha_salida: params.fechaSalida,
    p_cantidad_adultos: params.cantidadAdultos,
    p_cantidad_ninos: params.cantidadNinos,
    p_origen: params.origen,
    p_observaciones: params.observaciones ?? null,
  })
  if (error) throw error
  return data?.[0] ?? null
}

export const getHabitacionesCliente = async () => {
  const { data, error } = await supabase
    .from('vista_habitaciones_disponibles')
    .select('*')
  if (error) throw error
  return data ?? []
}

// ── REPORTES ──────────────────────────────────────
export const getReportesResumen = async () => {
  const [reservasRes, pagosRes, habitacionesRes, incidenciasRes] = await Promise.all([
    supabase.from('reservas').select('id, estado, created_at, total_estimado'),
    supabase.from('pagos').select('id, monto, estado, fecha_pago, metodos_pago(nombre)'),
    supabase.from('habitaciones').select('id, estado, tipo_habitacion_id'),
    supabase.from('incidencias').select('id, estado, tipo, prioridad'),
  ])

  return {
    reservas: reservasRes.data ?? [],
    pagos: pagosRes.data ?? [],
    habitaciones: habitacionesRes.data ?? [],
    incidencias: incidenciasRes.data ?? [],
  }
}

export const getClientes = async () => {
  const { data, error } = await supabase
    .from('clientes')
    .select(`
      id,
      tipo_documento,
      numero_documento,
      usuarios ( nombre_completo, correo )
    `)
    .order('id')
  if (error) throw error
  return data ?? []
}

export const getTiposHabitacion = async () => {
  const { data, error } = await supabase
    .from('tipos_habitacion')
    .select('id, nombre, precio_base, capacidad_adultos')
  if (error) throw error
  return data ?? []
}

export const crearHabitacion = async (params: {
  numero: string
  piso: number
  tipoHabitacionId: string
  descripcion?: string
  disponibleOnline?: boolean
}) => {
  const { data, error } = await supabase
    .from('habitaciones')
    .insert({
      numero: params.numero,
      piso: params.piso,
      tipo_habitacion_id: params.tipoHabitacionId,
      descripcion: params.descripcion ?? null,
      disponible_online: params.disponibleOnline ?? true,
      estado: 'disponible',
    })
    .select()
  if (error) throw error
  return data?.[0] ?? null
}