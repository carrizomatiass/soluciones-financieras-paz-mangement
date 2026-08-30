import Link from "next/link"
import { getClientes } from "@/lib/sheets"
import { getVentasMoto } from "@/lib/sheets"
import { getPrestamos } from "@/lib/sheets"
import { getCuotas } from "@/lib/sheets"
import MetricCard from "@/components/dashboard/MetricCard"
import { formatMoney, formatDate, diasDesdeVencimiento } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export default async function DashboardPage() {
  const [clientes, ventas, prestamos, cuotas] = await Promise.all([
    getClientes(),
    getVentasMoto(),
    getPrestamos(),
    getCuotas(),
  ])

  const hoy = new Date().toISOString().slice(0, 10)
  const en7dias = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10)

  const vencidas = cuotas.filter(c => c.estado === "vencida")
  const proximas = cuotas.filter(
    c => c.estado === "pendiente" && c.fecha_vencimiento >= hoy && c.fecha_vencimiento <= en7dias
  )
  const cobradoMes = cuotas
    .filter(c => c.estado === "pagada" && (c.fecha_pago ?? "") >= inicioMes)
    .reduce((sum, c) => sum + (c.monto_pagado ?? c.monto), 0)

  const saldoCartera = cuotas
    .filter(c => c.estado !== "pagada")
    .reduce((sum, c) => sum + c.monto, 0)

  const contratosActivosMoto = ventas.filter(v => v.estado === "activo" || v.estado === "mora").length
  const contratosActivosPrestamo = prestamos.filter(p => p.estado === "activo" || p.estado === "mora").length

  // Build lookup for client names
  const clienteMap = new Map(clientes.map(c => [c.id, `${c.nombre} ${c.apellido}`]))

  // Cuotas vencidas enriquecidas
  const ventaMap = new Map(ventas.map(v => [v.id, v]))
  const prestamoMap = new Map(prestamos.map(p => [p.id, p]))

  function getContratoDesc(cuota: (typeof cuotas)[0]) {
    if (cuota.tipo === "moto") {
      const v = ventaMap.get(cuota.contrato_id)
      return v ? `${v.marca} ${v.modelo}` : "Moto"
    }
    const p = prestamoMap.get(cuota.contrato_id)
    return p ? `Préstamo ${formatMoney(p.monto_prestado)}` : "Préstamo"
  }

  function getClienteId(cuota: (typeof cuotas)[0]) {
    if (cuota.tipo === "moto") return ventaMap.get(cuota.contrato_id)?.cliente_id ?? ""
    return prestamoMap.get(cuota.contrato_id)?.cliente_id ?? ""
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Resumen operativo del negocio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/clientes/nuevo"
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors"
          >
            + Cliente
          </Link>
          <Link
            href="/ventas-moto/nueva"
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors"
          >
            + Venta Moto
          </Link>
          <Link
            href="/prestamos/nuevo"
            className="inline-flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            + Préstamo
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
        <MetricCard label="Clientes" value={clientes.length} />
        <MetricCard
          label="Contratos activos"
          value={contratosActivosMoto + contratosActivosPrestamo}
          sub={`${contratosActivosMoto} motos · ${contratosActivosPrestamo} préstamos`}
          variant="accent"
        />
        <MetricCard
          label="Cobrado este mes"
          value={formatMoney(cobradoMes)}
          variant="success"
        />
        <MetricCard
          label="Cuotas vencidas"
          value={vencidas.length}
          variant={vencidas.length > 0 ? "danger" : "default"}
        />
        <MetricCard
          label="Vencen en 7 días"
          value={proximas.length}
          variant={proximas.length > 0 ? "warning" : "default"}
        />
        <MetricCard
          label="Saldo en cartera"
          value={formatMoney(saldoCartera)}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Cuotas vencidas */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Cuotas vencidas</h2>
            <Link href="/cuotas?estado=vencida" className="text-xs text-blue-600 hover:underline">
              Ver todas
            </Link>
          </div>
          {vencidas.length === 0 ? (
            <div className="px-5 py-8 text-center text-slate-400 text-sm">
              No hay cuotas vencidas
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {vencidas.slice(0, 8).map(c => {
                const clienteId = getClienteId(c)
                const clienteNombre = clienteMap.get(clienteId) ?? "—"
                const dias = diasDesdeVencimiento(c.fecha_vencimiento)
                return (
                  <div key={c.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{clienteNombre}</p>
                      <p className="text-xs text-slate-400">
                        {getContratoDesc(c)} · Cuota {c.nro_cuota} · {formatDate(c.fecha_vencimiento)}
                      </p>
                    </div>
                    <div className="text-right ml-4 flex-shrink-0">
                      <p className="text-sm font-semibold text-slate-900">{formatMoney(c.monto)}</p>
                      <Badge variant="destructive" className="text-xs">{dias}d atrás</Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Cuotas próximas */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Vencen en 7 días</h2>
            <Link href="/cuotas?estado=pendiente" className="text-xs text-blue-600 hover:underline">
              Ver todas
            </Link>
          </div>
          {proximas.length === 0 ? (
            <div className="px-5 py-8 text-center text-slate-400 text-sm">
              No hay cuotas próximas a vencer
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {proximas.slice(0, 8).map(c => {
                const clienteId = getClienteId(c)
                const clienteNombre = clienteMap.get(clienteId) ?? "—"
                return (
                  <div key={c.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{clienteNombre}</p>
                      <p className="text-xs text-slate-400">
                        {getContratoDesc(c)} · Cuota {c.nro_cuota}
                      </p>
                    </div>
                    <div className="text-right ml-4 flex-shrink-0">
                      <p className="text-sm font-semibold text-slate-900">{formatMoney(c.monto)}</p>
                      <p className="text-xs text-slate-400">{formatDate(c.fecha_vencimiento)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
