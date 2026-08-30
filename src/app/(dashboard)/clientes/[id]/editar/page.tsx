import { notFound } from "next/navigation"
import { getCliente } from "@/lib/sheets"
import ClienteForm from "@/components/forms/ClienteForm"


export default async function EditarClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cliente = await getCliente(id)
  if (!cliente) notFound()

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Editar — {cliente.nombre} {cliente.apellido}
        </h1>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <ClienteForm cliente={cliente} />
      </div>
    </div>
  )
}
