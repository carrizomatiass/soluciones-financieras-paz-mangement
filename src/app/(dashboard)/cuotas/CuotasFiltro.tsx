"use client"

import { useRouter, usePathname } from "next/navigation"

interface Props {
  currentEstado?: string
  currentTipo?: string
}

export default function CuotasFiltro({ currentEstado, currentTipo }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  function setFilter(key: string, value: string | undefined) {
    const params = new URLSearchParams()
    if (key !== "estado" && currentEstado) params.set("estado", currentEstado)
    if (key !== "tipo" && currentTipo) params.set("tipo", currentTipo)
    if (value) params.set(key, value)
    router.push(`${pathname}?${params.toString()}`)
  }

  const btnClass = (active: boolean) =>
    `px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
      active
        ? "bg-blue-600 text-white"
        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
    }`

  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex gap-1">
        <button className={btnClass(!currentEstado)} onClick={() => setFilter("estado", undefined)}>Todos</button>
        <button className={btnClass(currentEstado === "vencida")} onClick={() => setFilter("estado", "vencida")}>Vencidas</button>
        <button className={btnClass(currentEstado === "pendiente")} onClick={() => setFilter("estado", "pendiente")}>Pendientes</button>
        <button className={btnClass(currentEstado === "pagada")} onClick={() => setFilter("estado", "pagada")}>Pagadas</button>
      </div>
      <div className="flex gap-1">
        <button className={btnClass(!currentTipo)} onClick={() => setFilter("tipo", undefined)}>Motos + Préstamos</button>
        <button className={btnClass(currentTipo === "moto")} onClick={() => setFilter("tipo", "moto")}>Solo motos</button>
        <button className={btnClass(currentTipo === "prestamo")} onClick={() => setFilter("tipo", "prestamo")}>Solo préstamos</button>
      </div>
    </div>
  )
}
