import { Suspense } from "react"
import { getClientes } from "@/lib/sheets"
import PrestamoForm from "@/components/forms/PrestamoForm"


export default async function NuevoPrestamoPage() {
  const clientes = await getClientes()

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Nuevo préstamo</h1>
        <p className="text-slate-500 text-sm mt-1">Cargá los datos del préstamo</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <Suspense>
          <PrestamoForm clientes={clientes} />
        </Suspense>
      </div>
    </div>
  )
}
