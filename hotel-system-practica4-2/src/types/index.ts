export type RolUsuario =
  | 'Cliente'
  | 'Administrador'
  | 'Recepcionista'
  | 'Housekeeping'
  | 'Caja'
  | 'Supervisor'

export interface PerfilUsuario {
  usuario_id: string
  auth_user_id: string
  nombre_completo: string
  correo: string
  telefono: string | null
  foto_url: string | null
  estado: string
  rol: RolUsuario
  cliente_id: string | null
  tipo_documento: string | null
  numero_documento: string | null
  nacionalidad: string | null
  fecha_nacimiento: string | null
  direccion: string | null
  ciudad: string | null
  pais: string | null
}

export interface EstadoPerfil {
  usuario_id: string
  correo: string
  rol: RolUsuario
  tiene_perfil_cliente: boolean
  cliente_id: string | null
}