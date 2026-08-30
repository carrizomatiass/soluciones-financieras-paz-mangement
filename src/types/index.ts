export type EstadoContrato = "activo" | "cancelado" | "mora"
export type EstadoCuota = "pendiente" | "pagada" | "vencida"
export type TipoCuota = "moto" | "prestamo"
export type TipoComprobante = "recibo_cuota" | "contrato_moto" | "contrato_prestamo"

export interface Cliente {
  id: string
  nombre: string
  apellido: string
  dni: string
  telefono: string
  email?: string
  direccion?: string
  localidad?: string
  fecha_alta: string
  notas?: string
}

export interface VentaMoto {
  id: string
  cliente_id: string
  marca: string
  modelo: string
  anio?: string
  patente?: string
  precio_total: number
  entrega_inicial: number
  saldo_financiado: number
  cant_cuotas: number
  monto_cuota: number
  dia_vencimiento: number
  fecha_inicio: string
  estado: EstadoContrato
  notas?: string
}

export interface Prestamo {
  id: string
  cliente_id: string
  monto_prestado: number
  interes_pct: number
  monto_total: number
  cant_cuotas: number
  monto_cuota: number
  dia_vencimiento: number
  fecha_inicio: string
  estado: EstadoContrato
  notas?: string
}

export interface Cuota {
  id: string
  tipo: TipoCuota
  contrato_id: string
  nro_cuota: number
  fecha_vencimiento: string
  monto: number
  estado: EstadoCuota
  fecha_pago?: string
  monto_pagado?: number
}

export interface Comprobante {
  id: string
  nro_comprobante: string
  tipo: TipoComprobante
  contrato_id: string
  cuota_id?: string
  fecha: string
  monto: number
  emitido_por: string
}

// Vistas enriquecidas con datos de cliente
export interface VentaMotoConCliente extends VentaMoto {
  cliente: Cliente
}

export interface PrestamoConCliente extends Prestamo {
  cliente: Cliente
}

export interface CuotaConContrato extends Cuota {
  cliente_nombre: string
  cliente_id: string
  contrato_desc: string // "Zanella 150" o "Préstamo $50.000"
}

// Dashboard
export interface DashboardStats {
  total_clientes: number
  contratos_activos: number
  contratos_moto_activos: number
  contratos_prestamo_activos: number
  cuotas_vencidas: number
  cuotas_proximas_7dias: number
  cobrado_mes: number
  saldo_cartera: number
}
