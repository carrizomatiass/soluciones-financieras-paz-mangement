"use client"

import { useState } from "react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { formatDate } from "@/lib/utils"
import type { Cliente } from "@/types"

interface Props {
  clientes: Cliente[]
}

export default function ClienteSearch({ clientes }: Props) {
  const [q, setQ] = useState("")

  const filtered = q.trim()
    ? clientes.filter(c => {
        const term = q.toLowerCase()
        return (
          c.nombre.toLowerCase().includes(term) ||
          c.apellido.toLowerCase().includes(term) ||
          c.dni.includes(term) ||
          c.telefono.includes(term)
        )
      })
    : clientes

  return (
    <div>
      <div className="mb-4">
        <Input
          placeholder="Buscar por nombre, apellido, DNI o teléfono..."
          value={q}
          onChange={e => setQ(e.target.value)}
          className="max-w-md"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Nombre</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">DNI</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Teléfono</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Localidad</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600">Alta</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-slate-400">
                  {q ? "Sin resultados" : "No hay clientes cargados"}
                </td>
              </tr>
            ) : (
              filtered.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {c.apellido}, {c.nombre}
                  </td>
                  <td className="px-4 py-3 text-slate-600 tabular-nums">{c.dni}</td>
                  <td className="px-4 py-3 text-slate-600">{c.telefono}</td>
                  <td className="px-4 py-3 text-slate-500">{c.localidad || "-"}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDate(c.fecha_alta)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/clientes/${c.id}`}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400 mt-2">{filtered.length} resultado{filtered.length !== 1 ? "s" : ""}</p>
    </div>
  )
}
