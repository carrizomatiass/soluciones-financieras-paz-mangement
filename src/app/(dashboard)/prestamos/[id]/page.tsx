import { notFound } from "next/navigation"
import Link from "next/link"
import { getPrestamo, getCliente, getCuotasByContrato, getComprobantes } from "@/lib/sheets"
import { formatMoney, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import CuotasTable from "@/components/tables/CuotasTable"


const estadoBadge = {
  activo: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Activo</Badge>,
  mora: <Badge variant="destructive">En mora</Badge>,
  cancelado: <Badge variant="secondary">Cancelado</Badge>,
}

export default async function PrestamoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const prestamo = await getPrestamo(id)
  if (!prestamo) notFound()

  const [cliente, cuotas, comprobantes] = await Promise.all([
    getCliente(prestamo.cliente_id),
    getCuotasByContrato("prestamo", id),
    getComprobantes(),
  ])

  const comprobanteContrato = comprobantes.find(
    c => c.tipo === "contrato_prestamo" && c.contrato_id === id
  )

  return (
    <div className="max-w-4xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link href="/prestamos" className="hover:text-blue-600">Préstamos</Link>
            <span>/</span>
            <span>Préstamo #{prestamo.id}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Préstamo {formatMoney(prestamo.monto_prestado)}
          </h1>
          <div className="mt-2">{estadoBadge[prestamo.estado]}</div>
        </div>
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
              <dt className="text-slate-500">Capital prestado</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(prestamo.monto_prestado)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Interés</dt>
              <dd>{prestamo.interes_pct}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Total a devolver</dt>
              <dd className="tabular-nums">{formatMoney(prestamo.monto_total)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="text-slate-500">{prestamo.cant_cuotas} cuotas de</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(prestamo.monto_cuota)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Vencimiento</dt>
              <dd>Día {prestamo.dia_vencimiento} de cada mes</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Plan de cuotas</h2>
        <CuotasTable cuotas={cuotas} tipo="prestamo" contratoId={id} />
      </div>
    </div>
  )
}
