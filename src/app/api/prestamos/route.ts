import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { createPrestamo, createCuotas, createComprobante, SHEETS_CACHE_TAG } from "@/lib/sheets"
import { generarFechasVencimiento, today } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const body = await req.json()
  const {
    cliente_id,
    monto_prestado,
    interes_pct,
    cant_cuotas,
    monto_cuota,
    dia_vencimiento,
    fecha_inicio,
    notas,
  } = body

  const monto_total = monto_prestado * (1 + interes_pct / 100)

  const prestamo = await createPrestamo({
    cliente_id,
    monto_prestado,
    interes_pct,
    monto_total,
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
      tipo: "prestamo" as const,
      contrato_id: prestamo.id,
      nro_cuota: i + 1,
      fecha_vencimiento: fecha,
      monto: monto_cuota,
      estado: "pendiente" as const,
    }))
  )

  await createComprobante({
    tipo: "contrato_prestamo",
    contrato_id: prestamo.id,
    fecha: today(),
    monto: monto_total,
    emitido_por: session.user.name ?? "Sistema",
  })

  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json(prestamo, { status: 201 })
}
