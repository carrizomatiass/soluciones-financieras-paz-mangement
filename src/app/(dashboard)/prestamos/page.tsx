import Link from "next/link"
import { getPrestamos, getClientes } from "@/lib/sheets"
import { formatMoney, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"


const estadoBadge = {
  activo: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Activo</Badge>,
  mora: <Badge variant="destructive">En mora</Badge>,
  cancelado: <Badge variant="secondary">Cancelado</Badge>,
}

export default async function PrestamosPage() {
  const [prestamos, clientes] = await Promise.all([getPrestamos(), getClientes()])
  const clienteMap = new Map(clientes.map(c => [c.id, `${c.apellido}, ${c.nombre}`]))
  const sorted = [...prestamos].sort((a, b) => Number(b.id) - Number(a.id))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Préstamos</h1>
          <p className="text-slate-500 text-sm mt-1">{prestamos.length} contratos</p>
        </div>
        <Link
          href="/prestamos/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Nuevo préstamo
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Cliente</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Capital</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Total</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Cuota</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Interés</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Inicio</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Estado</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-slate-400">Sin préstamos registrados</td>
              </tr>
            ) : (
              sorted.map(p => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {clienteMap.get(p.cliente_id) ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(p.monto_prestado)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(p.monto_total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatMoney(p.monto_cuota)}/mes</td>
                  <td className="px-4 py-3 text-slate-500">{p.interes_pct}%</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(p.fecha_inicio)}</td>
                  <td className="px-4 py-3">{estadoBadge[p.estado]}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/prestamos/${p.id}`} className="text-blue-600 hover:underline font-medium">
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
