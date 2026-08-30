import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { pagarCuota, getCuotas, updateVentaMotoEstado, updatePrestamoEstado, createComprobante, SHEETS_CACHE_TAG } from "@/lib/sheets"
import { today } from "@/lib/utils"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id: cuotaId } = await params
  const body = await req.json()
  const { monto_pagado, fecha_pago } = body
  const fechaPago = fecha_pago ?? today()

  await pagarCuota(cuotaId, monto_pagado, fechaPago)

  const todas = await getCuotas()
  const cuota = todas.find(c => c.id === cuotaId)
  if (!cuota) return NextResponse.json({ error: "Cuota no encontrada" }, { status: 404 })

  const comprobante = await createComprobante({
    tipo: "recibo_cuota",
    contrato_id: cuota.contrato_id,
    cuota_id: cuotaId,
    fecha: fechaPago,
    monto: monto_pagado,
    emitido_por: session.user.name ?? "Sistema",
  })

  const cuotasContrato = todas
    .map(c => c.id === cuotaId ? { ...c, estado: "pagada" as const } : c)
    .filter(c => c.tipo === cuota.tipo && c.contrato_id === cuota.contrato_id)

  const todasPagadas = cuotasContrato.every(c => c.estado === "pagada")
  if (todasPagadas) {
    if (cuota.tipo === "moto") await updateVentaMotoEstado(cuota.contrato_id, "cancelado")
    else await updatePrestamoEstado(cuota.contrato_id, "cancelado")
  }

  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json({ ok: true, comprobante_id: comprobante.id })
}
