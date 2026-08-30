import { notFound } from "next/navigation"
import Link from "next/link"
import { getVentaMoto, getCliente, getCuotasByContrato, getComprobantes } from "@/lib/sheets"
import { formatMoney, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import CuotasTable from "@/components/tables/CuotasTable"


const estadoBadge = {
  activo: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Activo</Badge>,
  mora: <Badge variant="destructive">En mora</Badge>,
  cancelado: <Badge variant="secondary">Cancelado</Badge>,
}

export default async function VentaMotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const venta = await getVentaMoto(id)
  if (!venta) notFound()

  const [cliente, cuotas, comprobantes] = await Promise.all([
    getCliente(venta.cliente_id),
    getCuotasByContrato("moto", id),
    getComprobantes(),
  ])

  const comprobanteContrato = comprobantes.find(
    c => c.tipo === "contrato_moto" && c.contrato_id === id
  )

  return (
    <div className="max-w-4xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link href="/ventas-moto" className="hover:text-blue-600">Ventas de motos</Link>
            <span>/</span>
            <span>{venta.marca} {venta.modelo}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {venta.marca} {venta.modelo} {venta.anio ? `(${venta.anio})` : ""}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            {estadoBadge[venta.estado]}
            {venta.patente && (
              <span className="text-sm text-slate-500">Patente: {venta.patente}</span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {comprobanteContrato && (
            <Link
              href={`/comprobantes/${comprobanteContrato.id}`}
              target="_blank"
              className="px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Ver contrato
            </Link>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="grid sm:grid-cols-2 gap-5 mb-6">
        {cliente && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Cliente</h2>
            <Link href={`/clientes/${cliente.id}`} className="text-blue-600 hover:underline font-medium">
              {cliente.nombre} {cliente.apellido}
            </Link>
            <p className="text-sm text-slate-500">DNI {cliente.dni} · {cliente.telefono}</p>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Condiciones</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Precio total</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(venta.precio_total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Entrega inicial</dt>
              <dd className="tabular-nums">{formatMoney(venta.entrega_inicial)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Saldo financiado</dt>
              <dd className="tabular-nums">{formatMoney(venta.saldo_financiado)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="text-slate-500">{venta.cant_cuotas} cuotas de</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(venta.monto_cuota)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Vencimiento</dt>
              <dd>Día {venta.dia_vencimiento} de cada mes</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Cuotas */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Plan de cuotas</h2>
        <CuotasTable cuotas={cuotas} tipo="moto" contratoId={id} />
      </div>
    </div>
  )
}
