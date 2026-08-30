"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatMoney, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Cuota } from "@/types"

interface Props {
  cuotas: Cuota[]
  tipo: "moto" | "prestamo"
  contratoId: string
}

const estadoBadge = {
  pendiente: <Badge variant="outline">Pendiente</Badge>,
  pagada: <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Pagada</Badge>,
  vencida: <Badge variant="destructive">Vencida</Badge>,
}

export default function CuotasTable({ cuotas, tipo, contratoId }: Props) {
  const router = useRouter()
  const [pagando, setPagando] = useState<string | null>(null)
  const [montoPagado, setMontoPagado] = useState<number>(0)

  async function handlePagar(cuota: Cuota) {
    if (pagando) return
    setPagando(cuota.id)
    setMontoPagado(cuota.monto)
    // Confirm dialog handled inline below
  }

  async function confirmarPago(cuota: Cuota) {
    const res = await fetch(`/api/cuotas/${cuota.id}/pagar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        monto_pagado: montoPagado,
        fecha_pago: new Date().toISOString().slice(0, 10),
      }),
    })
    if (res.ok) {
      const data = await res.json()
      setPagando(null)
      router.refresh()
      if (data.comprobante_id) {
        window.open(`/comprobantes/${data.comprobante_id}`, "_blank")
      }
    }
  }

  const totalPagado = cuotas.filter(c => c.estado === "pagada").reduce((s, c) => s + (c.monto_pagado ?? c.monto), 0)
  const totalPendiente = cuotas.filter(c => c.estado !== "pagada").reduce((s, c) => s + c.monto, 0)

  return (
    <div>
      <div className="flex gap-6 text-sm mb-4">
        <div>
          <span className="text-slate-400">Pagado: </span>
          <span className="font-semibold text-emerald-700">{formatMoney(totalPagado)}</span>
        </div>
        <div>
          <span className="text-slate-400">Pendiente: </span>
          <span className="font-semibold text-slate-900">{formatMoney(totalPendiente)}</span>
        </div>
        <div>
          <span className="text-slate-400">Cuotas: </span>
          <span className="font-semibold">
            {cuotas.filter(c => c.estado === "pagada").length}/{cuotas.length}
          </span>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-2.5 font-semibold text-slate-600 w-12">#</th>
              <th className="text-left px-4 py-2.5 font-semibold text-slate-600">Vencimiento</th>
              <th className="text-right px-4 py-2.5 font-semibold text-slate-600">Monto</th>
              <th className="text-left px-4 py-2.5 font-semibold text-slate-600">Estado</th>
              <th className="text-left px-4 py-2.5 font-semibold text-slate-600">Fecha pago</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cuotas.map(c => (
              <>
                <tr
                  key={c.id}
                  className={c.estado === "vencida" ? "bg-red-50" : c.estado === "pagada" ? "bg-slate-50/50" : ""}
                >
                  <td className="px-4 py-2.5 tabular-nums text-slate-500">{c.nro_cuota}</td>
                  <td className="px-4 py-2.5">{formatDate(c.fecha_vencimiento)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatMoney(c.monto)}</td>
                  <td className="px-4 py-2.5">{estadoBadge[c.estado]}</td>
                  <td className="px-4 py-2.5 text-slate-400">
                    {c.fecha_pago ? formatDate(c.fecha_pago) : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {c.estado !== "pagada" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePagar(c)}
                        className="text-xs h-7"
                      >
                        Cobrar
                      </Button>
                    )}
                  </td>
                </tr>
                {pagando === c.id && (
                  <tr key={`${c.id}-confirm`}>
                    <td colSpan={6} className="px-4 py-3 bg-blue-50 border-b border-blue-100">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-700">Monto a cobrar:</span>
                        <input
                          type="number"
                          value={montoPagado}
                          onChange={e => setMontoPagado(Number(e.target.value))}
                          className="w-32 px-2 py-1 border border-slate-300 rounded text-sm"
                        />
                        <Button size="sm" onClick={() => confirmarPago(c)} className="h-7 text-xs">
                          Confirmar pago
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setPagando(null)} className="h-7 text-xs">
                          Cancelar
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
