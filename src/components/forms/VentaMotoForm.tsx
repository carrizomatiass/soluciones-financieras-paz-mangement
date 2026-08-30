"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatMoney, generarFechasVencimiento } from "@/lib/utils"
import type { Cliente } from "@/types"

const schema = z.object({
  cliente_id: z.string().min(1, "Seleccioná un cliente"),
  marca: z.string().min(1, "Requerido"),
  modelo: z.string().min(1, "Requerido"),
  anio: z.string().optional(),
  patente: z.string().optional(),
  precio_total: z.coerce.number().positive("Debe ser mayor a 0"),
  entrega_inicial: z.coerce.number().min(0),
  cant_cuotas: z.coerce.number().int().positive(),
  monto_cuota: z.coerce.number().positive(),
  dia_vencimiento: z.coerce.number().int().min(1).max(28),
  fecha_inicio: z.string().min(1, "Requerido"),
  notas: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  clientes: Cliente[]
}

export default function VentaMotoForm({ clientes }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedClienteId = searchParams.get("clienteId") ?? ""
  const [clienteSearch, setClienteSearch] = useState("")
  const [showPreview, setShowPreview] = useState(false)

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      cliente_id: preselectedClienteId,
      dia_vencimiento: 10,
      entrega_inicial: 0,
      fecha_inicio: new Date().toISOString().slice(0, 10),
    },
  })

  const values = watch()
  const saldo = (values.precio_total || 0) - (values.entrega_inicial || 0)

  const clientesFiltrados = clienteSearch
    ? clientes.filter(c =>
        `${c.nombre} ${c.apellido} ${c.dni}`.toLowerCase().includes(clienteSearch.toLowerCase())
      )
    : clientes

  const clienteSeleccionado = clientes.find(c => c.id === values.cliente_id)

  async function onSubmit(data: FormData) {
    const res = await fetch("/api/ventas-moto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      const result = await res.json()
      router.push(`/ventas-moto/${result.id}`)
      router.refresh()
    }
  }

  const fechasPreview =
    showPreview && values.fecha_inicio && values.cant_cuotas && values.dia_vencimiento
      ? generarFechasVencimiento(values.fecha_inicio, values.cant_cuotas, values.dia_vencimiento)
      : []

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Cliente */}
      <div className="space-y-2">
        <Label>Cliente *</Label>
        {clienteSeleccionado ? (
          <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex-1">
              <p className="font-medium text-blue-900">
                {clienteSeleccionado.nombre} {clienteSeleccionado.apellido}
              </p>
              <p className="text-xs text-blue-600">DNI {clienteSeleccionado.dni} · {clienteSeleccionado.telefono}</p>
            </div>
            <button
              type="button"
              onClick={() => setValue("cliente_id", "")}
              className="text-xs text-blue-600 hover:underline"
            >
              Cambiar
            </button>
          </div>
        ) : (
          <div>
            <Input
              placeholder="Buscar cliente por nombre o DNI..."
              value={clienteSearch}
              onChange={e => setClienteSearch(e.target.value)}
              className="mb-2"
            />
            <div className="border rounded-lg max-h-40 overflow-y-auto">
              {clientesFiltrados.slice(0, 10).map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setValue("cliente_id", c.id)
                    setClienteSearch("")
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0"
                >
                  <span className="font-medium">{c.apellido}, {c.nombre}</span>
                  <span className="text-slate-400 ml-2">DNI {c.dni}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {errors.cliente_id && <p className="text-xs text-red-600">{errors.cliente_id.message}</p>}
        <input type="hidden" {...register("cliente_id")} />
      </div>

      {/* Moto */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Marca *</Label>
          <Input {...register("marca")} placeholder="Ej: Zanella, Honda" />
          {errors.marca && <p className="text-xs text-red-600">{errors.marca.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Modelo *</Label>
          <Input {...register("modelo")} placeholder="Ej: Due 150cc" />
          {errors.modelo && <p className="text-xs text-red-600">{errors.modelo.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Año</Label>
          <Input {...register("anio")} placeholder="2024" />
        </div>
        <div className="space-y-2">
          <Label>Patente</Label>
          <Input {...register("patente")} placeholder="ABC 123" />
        </div>
      </div>

      {/* Financiación */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Precio total *</Label>
          <Input type="number" {...register("precio_total")} placeholder="0" />
          {errors.precio_total && <p className="text-xs text-red-600">{errors.precio_total.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Entrega inicial</Label>
          <Input type="number" {...register("entrega_inicial")} placeholder="0" />
        </div>
      </div>

      {saldo > 0 && (
        <div className="bg-slate-50 rounded-lg p-3 text-sm">
          <span className="text-slate-500">Saldo a financiar: </span>
          <span className="font-semibold text-slate-900">{formatMoney(saldo)}</span>
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Cant. cuotas *</Label>
          <Input type="number" {...register("cant_cuotas")} placeholder="12" />
          {errors.cant_cuotas && <p className="text-xs text-red-600">{errors.cant_cuotas.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Monto por cuota *</Label>
          <Input type="number" {...register("monto_cuota")} placeholder="0" />
          {errors.monto_cuota && <p className="text-xs text-red-600">{errors.monto_cuota.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Día de vencimiento *</Label>
          <Input type="number" {...register("dia_vencimiento")} min={1} max={28} />
          {errors.dia_vencimiento && <p className="text-xs text-red-600">{errors.dia_vencimiento.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Fecha primer vencimiento *</Label>
        <Input type="date" {...register("fecha_inicio")} className="max-w-xs" />
        {errors.fecha_inicio && <p className="text-xs text-red-600">{errors.fecha_inicio.message}</p>}
      </div>

      {values.cant_cuotas > 0 && values.fecha_inicio && (
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className="text-sm text-blue-600 hover:underline"
        >
          {showPreview ? "Ocultar" : "Ver"} plan de cuotas
        </button>
      )}

      {showPreview && fechasPreview.length > 0 && (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-3 py-2 font-semibold text-slate-600">Cuota</th>
                <th className="text-left px-3 py-2 font-semibold text-slate-600">Vencimiento</th>
                <th className="text-right px-3 py-2 font-semibold text-slate-600">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fechasPreview.map((f, i) => (
                <tr key={i}>
                  <td className="px-3 py-1.5 tabular-nums">{i + 1}</td>
                  <td className="px-3 py-1.5">{f}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {formatMoney(values.monto_cuota || 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="space-y-2">
        <Label>Notas</Label>
        <Textarea {...register("notas")} rows={2} />
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : "Crear venta"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
