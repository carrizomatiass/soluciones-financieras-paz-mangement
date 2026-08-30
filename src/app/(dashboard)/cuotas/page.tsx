import { getCuotas, getVentasMoto, getPrestamos, getClientes } from "@/lib/sheets"
import { formatMoney, formatDate, diasDesdeVencimiento } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import CuotasFiltro from "./CuotasFiltro"
import SyncButton from "./SyncButton"


export default async function CuotasPage({
  searchParams,
}: {
  searchParams: { estado?: string; tipo?: string }
}) {
  const [cuotas, ventas, prestamos, clientes] = await Promise.all([
    getCuotas(),
    getVentasMoto(),
    getPrestamos(),
    getClientes(),
  ])

  const clienteMap = new Map(clientes.map(c => [c.id, `${c.nombre} ${c.apellido}`]))
  const ventaMap = new Map(ventas.map(v => [v.id, v]))
  const prestamoMap = new Map(prestamos.map(p => [p.id, p]))

  const enriched = cuotas
    .filter(c => {
      if (searchParams.estado && c.estado !== searchParams.estado) return false
      if (searchParams.tipo && c.tipo !== searchParams.tipo) return false
      return true
    })
    .map(c => {
      const clienteId =
        c.tipo === "moto"
          ? ventaMap.get(c.contrato_id)?.cliente_id ?? ""
          : prestamoMap.get(c.contrato_id)?.cliente_id ?? ""
      const desc =
        c.tipo === "moto"
          ? (() => { const v = ventaMap.get(c.contrato_id); return v ? `${v.marca} ${v.modelo}` : "Moto" })()
          : (() => { const p = prestamoMap.get(c.contrato_id); return p ? `Préstamo ${formatMoney(p.monto_prestado)}` : "Préstamo" })()
      return {
        ...c,
        clienteNombre: clienteMap.get(clienteId) ?? "—",
        clienteId,
        contratoDesc: desc,
      }
    })
    .sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento))

  const totalMonto = enriched.filter(c => c.estado !== "pagada").reduce((s, c) => s + c.monto, 0)

  const estadoBadge = {
    pendiente: <Badge variant="outline">Pendiente</Badge>,
    pagada: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Pagada</Badge>,
    vencida: <Badge variant="destructive">Vencida</Badge>,
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cuotas</h1>
          <p className="text-slate-500 text-sm mt-1">
            {enriched.length} cuotas · Pendiente: {formatMoney(totalMonto)}
          </p>
        </div>
        <SyncButton />
      </div>

      <CuotasFiltro currentEstado={searchParams.estado} currentTipo={searchParams.tipo} />

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Cliente</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Contrato</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Cuota</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Vencimiento</th>
              <th className="text-right px-4 py-3 font-semibold text-slate-600">Monto</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {enriched.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-slate-400">
                  Sin cuotas con esos filtros
                </td>
              </tr>
            ) : (
              enriched.map(c => {
                const href =
                  c.tipo === "moto"
                    ? `/ventas-moto/${c.contrato_id}`
                    : `/prestamos/${c.contrato_id}`
                const dias = c.estado === "vencida" ? diasDesdeVencimiento(c.fecha_vencimiento) : null
                return (
                  <tr key={c.id} className={c.estado === "vencida" ? "bg-red-50" : ""}>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.clienteNombre}</td>
                    <td className="px-4 py-3 text-slate-600">{c.contratoDesc}</td>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{c.nro_cuota}</td>
                    <td className="px-4 py-3">
                      {formatDate(c.fecha_vencimiento)}
                      {dias !== null && (
                        <span className="text-xs text-red-600 ml-2">({dias}d)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">
                      {formatMoney(c.monto)}
                    </td>
                    <td className="px-4 py-3">
                      <a href={href} className="inline-flex items-center gap-2 hover:opacity-80">
                        {estadoBadge[c.estado]}
                      </a>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
