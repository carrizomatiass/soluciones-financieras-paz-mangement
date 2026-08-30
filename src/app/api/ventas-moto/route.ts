import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { createVentaMoto, createCuotas, createComprobante, SHEETS_CACHE_TAG } from "@/lib/sheets"
import { generarFechasVencimiento, today } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const body = await req.json()
  const {
    cliente_id,
    marca,
    modelo,
    anio,
    patente,
    precio_total,
    entrega_inicial,
    cant_cuotas,
    monto_cuota,
    dia_vencimiento,
    fecha_inicio,
    notas,
  } = body

  const saldo_financiado = precio_total - entrega_inicial

  const venta = await createVentaMoto({
    cliente_id,
    marca,
    modelo,
    anio,
    patente,
    precio_total,
    entrega_inicial,
    saldo_financiado,
    cant_cuotas,
    monto_cuota,
    dia_vencimiento,
    fecha_inicio,
    estado: "activo",
    notas,
  })

  const fechas = generarFechasVencimiento(fecha_inicio, cant_cuotas, dia_vencimiento)
  await createCuotas(
    fechas.map((fecha, i) => ({
      tipo: "moto" as const,
      contrato_id: venta.id,
      nro_cuota: i + 1,
      fecha_vencimiento: fecha,
      monto: monto_cuota,
      estado: "pendiente" as const,
    }))
  )

  await createComprobante({
    tipo: "contrato_moto",
    contrato_id: venta.id,
    fecha: today(),
    monto: precio_total,
    emitido_por: session.user.name ?? "Sistema",
  })

  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json(venta, { status: 201 })
}
