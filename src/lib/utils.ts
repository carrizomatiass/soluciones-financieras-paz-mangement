import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, parseISO, isValid, addMonths, setDate } from "date-fns"
import { es } from "date-fns/locale"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return "-"
  try {
    const d = parseISO(dateStr)
    if (!isValid(d)) return dateStr
    return format(d, "dd/MM/yyyy", { locale: es })
  } catch {
    return dateStr
  }
}

export function formatDateLong(dateStr: string | undefined): string {
  if (!dateStr) return "-"
  try {
    const d = parseISO(dateStr)
    if (!isValid(d)) return dateStr
    return format(d, "d 'de' MMMM 'de' yyyy", { locale: es })
  } catch {
    return dateStr
  }
}

export function today(): string {
  return format(new Date(), "yyyy-MM-dd")
}

export function diasDesdeVencimiento(fechaVencimiento: string): number {
  const venc = parseISO(fechaVencimiento)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const diff = hoy.getTime() - venc.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

// Genera las fechas de vencimiento para N cuotas a partir de una fecha inicio y día de vencimiento
export function generarFechasVencimiento(
  fechaInicio: string,
  cantCuotas: number,
  diaVencimiento: number
): string[] {
  const fechas: string[] = []
  const base = parseISO(fechaInicio)

  for (let i = 0; i < cantCuotas; i++) {
    const mes = addMonths(base, i)
    // Ajustar al día de vencimiento (si el mes no tiene ese día, usa el último)
    const diasEnMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
    const dia = Math.min(diaVencimiento, diasEnMes)
    const fecha = setDate(mes, dia)
    fechas.push(format(fecha, "yyyy-MM-dd"))
  }

  return fechas
}

export function calcularSiguienteCuotaId(ids: string[]): string {
  if (ids.length === 0) return "1"
  const max = Math.max(...ids.map(id => parseInt(id) || 0))
  return String(max + 1)
}

export function generarNroComprobante(tipo: string, ids: string[]): string {
  const prefixes: Record<string, string> = {
    recibo_cuota: "REC",
    contrato_moto: "CVT",
    contrato_prestamo: "CPR",
  }
  const prefix = prefixes[tipo] ?? "DOC"
  const nextNum = ids.length + 1
  return `${prefix}-${String(nextNum).padStart(6, "0")}`
}
