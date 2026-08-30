import { notFound } from "next/navigation"
import { getComprobante, getCliente, getVentaMoto, getPrestamo, getCuotas } from "@/lib/sheets"
import { formatMoney, formatDateLong } from "@/lib/utils"


export default async function ComprobantePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const comp = await getComprobante(id)
  if (!comp) notFound()

  let clienteNombre = ""
  let clienteDni = ""
  let clienteTelefono = ""
  let contratoDesc = ""
  let cuotaDesc = ""

  if (comp.tipo === "recibo_cuota" || comp.tipo === "contrato_moto") {
    const venta = await getVentaMoto(comp.contrato_id)
    if (venta) {
      contratoDesc = `${venta.marca} ${venta.modelo}${venta.anio ? ` (${venta.anio})` : ""}`
      const cliente = await getCliente(venta.cliente_id)
      if (cliente) {
        clienteNombre = `${cliente.nombre} ${cliente.apellido}`
        clienteDni = cliente.dni
        clienteTelefono = cliente.telefono
      }
      if (comp.tipo === "recibo_cuota" && comp.cuota_id) {
        const cuotas = await getCuotas()
        const cuota = cuotas.find(c => c.id === comp.cuota_id)
        if (cuota) cuotaDesc = `Cuota ${cuota.nro_cuota} de ${venta.cant_cuotas}`
      }
    }
  } else {
    const prestamo = await getPrestamo(comp.contrato_id)
    if (prestamo) {
      contratoDesc = `Préstamo ${formatMoney(prestamo.monto_prestado)}`
      const cliente = await getCliente(prestamo.cliente_id)
      if (cliente) {
        clienteNombre = `${cliente.nombre} ${cliente.apellido}`
        clienteDni = cliente.dni
        clienteTelefono = cliente.telefono
      }
      if (comp.cuota_id) {
        const cuotas = await getCuotas()
        const cuota = cuotas.find(c => c.id === comp.cuota_id)
        if (cuota) cuotaDesc = `Cuota ${cuota.nro_cuota} de ${prestamo.cant_cuotas}`
      }
    }
  }

  const tipoLabel = {
    recibo_cuota: "RECIBO DE PAGO",
    contrato_moto: "CONTRATO DE VENTA",
    contrato_prestamo: "CONTRATO DE PRÉSTAMO",
  }[comp.tipo]

  return (
    <div>
      {/* Print button — hidden on print */}
      <div className="no-print mb-6 flex gap-3">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
        >
          Imprimir / PDF
        </button>
        <button onClick={() => window.history.back()} className="px-4 py-2 text-slate-600 text-sm font-medium rounded-lg border hover:bg-slate-50">
          Volver
        </button>
      </div>

      {/* Comprobante */}
      <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-10 print:border-0 print:rounded-none print:p-0">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Soluciones Financieras Paz</h1>
            <p className="text-slate-500 text-sm">Sistema de gestión</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold tracking-widest text-slate-400 uppercase">{tipoLabel}</p>
            <p className="text-2xl font-bold text-blue-600 tabular-nums mt-1">{comp.nro_comprobante}</p>
          </div>
        </div>

        <div className="border-t border-b border-slate-200 py-6 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Fecha</p>
              <p className="font-medium">{formatDateLong(comp.fecha)}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Monto</p>
              <p className="font-bold text-xl tabular-nums">{formatMoney(comp.monto)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Cliente</p>
              <p className="font-medium">{clienteNombre}</p>
              {clienteDni && <p className="text-slate-500 text-xs">DNI {clienteDni}</p>}
              {clienteTelefono && <p className="text-slate-500 text-xs">{clienteTelefono}</p>}
            </div>
            <div>
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Concepto</p>
              <p className="font-medium">{contratoDesc}</p>
              {cuotaDesc && <p className="text-slate-500 text-xs">{cuotaDesc}</p>}
            </div>
          </div>
        </div>

        <div className="text-sm text-slate-500 flex items-center justify-between">
          <p>Emitido por: {comp.emitido_por}</p>
          <p className="text-xs">ID: {comp.id}</p>
        </div>

        {/* Firma */}
        <div className="mt-16 pt-8 border-t border-dashed border-slate-300 grid grid-cols-2 gap-8 text-center text-xs text-slate-400">
          <div>
            <div className="border-b border-slate-400 mb-2 pb-6"></div>
            <p>Firma del cliente</p>
            <p className="font-medium text-slate-600">{clienteNombre}</p>
          </div>
          <div>
            <div className="border-b border-slate-400 mb-2 pb-6"></div>
            <p>Firma del responsable</p>
            <p className="font-medium text-slate-600">Soluciones Financieras Paz</p>
          </div>
        </div>
      </div>
    </div>
  )
}
