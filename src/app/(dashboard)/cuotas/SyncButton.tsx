"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function SyncButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState("")

  async function sync() {
    setLoading(true)
    const res = await fetch("/api/cuotas/sync-vencidas", { method: "POST" })
    const data = await res.json()
    setMsg(`${data.actualizadas} cuota${data.actualizadas !== 1 ? "s" : ""} actualizada${data.actualizadas !== 1 ? "s" : ""}`)
    setLoading(false)
    router.refresh()
    setTimeout(() => setMsg(""), 4000)
  }

  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-emerald-600">{msg}</span>}
      <Button variant="outline" size="sm" onClick={sync} disabled={loading}>
        {loading ? "Actualizando..." : "Sincronizar vencidas"}
      </Button>
    </div>
  )
}
