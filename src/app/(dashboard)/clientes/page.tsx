import Link from "next/link"
import { getClientes } from "@/lib/sheets"
import { formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import ClienteSearch from "./ClienteSearch"


export default async function ClientesPage() {
  const clientes = await getClientes()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clientes</h1>
          <p className="text-slate-500 text-sm mt-1">{clientes.length} clientes registrados</p>
        </div>
        <Link
          href="/clientes/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Nuevo cliente
        </Link>
      </div>

      <ClienteSearch clientes={clientes} />
    </div>
  )
}
