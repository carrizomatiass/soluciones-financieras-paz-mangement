import { notFound } from "next/navigation"
import Link from "next/link"
import { getCliente, getVentasMoto, getPrestamos, getCuotas } from "@/lib/sheets"
import { formatDate, formatMoney } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"


const estadoBadge = {
  activo: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Activo</Badge>,
  mora: <Badge variant="destructive">En mora</Badge>,
  cancelado: <Badge variant="secondary">Cancelado</Badge>,
}

const estadoCuotaBadge = {
  pendiente: <Badge variant="outline">Pendiente</Badge>,
  pagada: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Pagada</Badge>,
  vencida: <Badge variant="destructive">Vencida</Badge>,
}

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [cliente, ventas, prestamos, cuotas] = await Promise.all([
    getCliente(id),
    getVentasMoto(),
    getPrestamos(),
    getCuotas(),
  ])

  if (!cliente) notFound()

  const misVentas = ventas.filter(v => v.cliente_id === id)
  const misPrestamos = prestamos.filter(p => p.cliente_id === id)

  const cuotasPendientes = cuotas.filter(c => {
    if (c.estado === "pagada") return false
    if (c.tipo === "moto") return misVentas.some(v => v.id === c.contrato_id)
    return misPrestamos.some(p => p.id === c.contrato_id)
  })

  const totalDeuda = cuotasPendientes.reduce((sum, c) => sum + c.monto, 0)

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link href="/clientes" className="hover:text-blue-600">Clientes</Link>
            <span>/</span>
            <span>{cliente.apellido}, {cliente.nombre}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {cliente.nombre} {cliente.apellido}
          </h1>
          {totalDeuda > 0 && (
            <p className="text-sm text-amber-600 mt-1">
              Deuda total: {formatMoney(totalDeuda)}
            </p>
          )}
        </div>
        <Link
          href={`/clientes/${id}/editar`}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          Editar
        </Link>
      </div>

      {/* Datos personales */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5">
        <h2 className="font-semibold text-slate-900 mb-4">Datos personales</h2>
        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div className="flex gap-3">
            <dt className="text-slate-400 w-24 shrink-0">DNI</dt>
            <dd className="font-medium tabular-nums">{cliente.dni}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="text-slate-400 w-24 shrink-0">Teléfono</dt>
            <dd className="font-medium">{cliente.telefono}</dd>
          </div>
          {cliente.email && (
            <div className="flex gap-3">
              <dt className="text-slate-400 w-24 shrink-0">Email</dt>
              <dd>{cliente.email}</dd>
            </div>
          )}
          {cliente.direccion && (
            <div className="flex gap-3">
              <dt className="text-slate-400 w-24 shrink-0">Dirección</dt>
              <dd>{cliente.direccion}</dd>
            </div>
          )}
          {cliente.localidad && (
            <div className="flex gap-3">
              <dt className="text-slate-400 w-24 shrink-0">Localidad</dt>
              <dd>{cliente.localidad}</dd>
            </div>
          )}
          <div className="flex gap-3">
            <dt className="text-slate-400 w-24 shrink-0">Alta</dt>
            <dd>{formatDate(cliente.fecha_alta)}</dd>
          </div>
          {cliente.notas && (
            <div className="flex gap-3 sm:col-span-2">
              <dt className="text-slate-400 w-24 shrink-0">Notas</dt>
              <dd className="text-slate-600">{cliente.notas}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Ventas de motos */}
      <div className="bg-white rounded-xl border border-slate-200 mb-5">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Ventas de motos ({misVentas.length})</h2>
          <Link
            href={`/ventas-moto/nueva?clienteId=${id}`}
            className="text-xs text-blue-600 hover:underline"
          >
            + Nueva venta
          </Link>
        </div>
        {misVentas.length === 0 ? (
          <div className="px-5 py-6 text-center text-slate-400 text-sm">Sin ventas registradas</div>
        ) : (
          <div className="divide-y divide-slate-50">
            {misVentas.map(v => {
              const cuotasVenta = cuotas.filter(c => c.tipo === "moto" && c.contrato_id === v.id)
              const pagadas = cuotasVenta.filter(c => c.estado === "pagada").length
              return (
                <div key={v.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      {v.marca} {v.modelo} {v.anio ? `(${v.anio})` : ""}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatMoney(v.monto_cuota)}/mes · {pagadas}/{v.cant_cuotas} cuotas · Inicio {formatDate(v.fecha_inicio)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    {estadoBadge[v.estado]}
                    <Link href={`/ventas-moto/${v.id}`} className="text-blue-600 hover:underline text-sm">
                      Ver
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Préstamos */}
      <div className="bg-white rounded-xl border border-slate-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Préstamos ({misPrestamos.length})</h2>
          <Link
            href={`/prestamos/nuevo?clienteId=${id}`}
            className="text-xs text-blue-600 hover:underline"
          >
            + Nuevo préstamo
          </Link>
        </div>
        {misPrestamos.length === 0 ? (
          <div className="px-5 py-6 text-center text-slate-400 text-sm">Sin préstamos registrados</div>
        ) : (
          <div className="divide-y divide-slate-50">
            {misPrestamos.map(p => {
              const cuotasPres = cuotas.filter(c => c.tipo === "prestamo" && c.contrato_id === p.id)
              const pagadas = cuotasPres.filter(c => c.estado === "pagada").length
              return (
                <div key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      Préstamo {formatMoney(p.monto_prestado)}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatMoney(p.monto_cuota)}/mes · {pagadas}/{p.cant_cuotas} cuotas · {p.interes_pct}% interés
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    {estadoBadge[p.estado]}
                    <Link href={`/prestamos/${p.id}`} className="text-blue-600 hover:underline text-sm">
                      Ver
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
