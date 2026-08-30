import Link from "next/link"
import { getVentasMoto, getClientes } from "@/lib/sheets"
import { formatMoney, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"


const estadoBadge = {
  activo: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Activo</Badge>,
  mora: <Badge variant="destructive">En mora</Badge>,
  cancelado: <Badge variant="secondary">Cancelado</Badge>,
}

export default async function VentasMotoPage() {
  const [ventas, clientes] = await Promise.all([getVentasMoto(), getClientes()])
  const clienteMap = new Map(clientes.map(c => [c.id, `${c.apellido}, ${c.nombre}`]))

  const sorted = [...ventas].sort((a, b) => Number(b.id) - Number(a.id))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ventas de motos</h1>
          <p className="text-slate-500 text-sm mt-1">{ventas.length} contratos</p>
        </div>
        <Link
          href="/ventas-moto/nueva"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Nueva venta
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Cliente</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Moto</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Precio</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Cuota</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Inicio</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Estado</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-slate-400">Sin ventas registradas</td>
              </tr>
            ) : (
              sorted.map(v => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {clienteMap.get(v.cliente_id) ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {v.marca} {v.modelo} {v.anio ? `(${v.anio})` : ""}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(v.precio_total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(v.monto_cuota)}/mes</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(v.fecha_inicio)}</td>
                  <td className="px-4 py-3">{estadoBadge[v.estado]}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/ventas-moto/${v.id}`} className="text-blue-600 hover:underline font-medium">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
