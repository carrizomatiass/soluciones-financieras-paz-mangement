import { Suspense } from "react"
import { getClientes } from "@/lib/sheets"
import VentaMotoForm from "@/components/forms/VentaMotoForm"


export default async function NuevaVentaPage() {
  const clientes = await getClientes()

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Nueva venta de moto</h1>
        <p className="text-slate-500 text-sm mt-1">Cargá los datos del contrato</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <Suspense>
          <VentaMotoForm clientes={clientes} />
        </Suspense>
      </div>
    </div>
  )
}
