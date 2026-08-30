import ClienteForm from "@/components/forms/ClienteForm"

export default function NuevoClientePage() {
  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Nuevo cliente</h1>
        <p className="text-slate-500 text-sm mt-1">Completá los datos del cliente</p>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <ClienteForm />
      </div>
    </div>
  )
}
