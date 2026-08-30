import { google } from "googleapis"
import { unstable_cache } from "next/cache"
import type {
  Cliente,
  VentaMoto,
  Prestamo,
  Cuota,
  Comprobante,
  EstadoContrato,
  EstadoCuota,
} from "@/types"

const SHEET_ID = process.env.GOOGLE_SHEET_ID!
export const SHEETS_CACHE_TAG = "sheets-data"

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })
}

async function getSheets() {
  const auth = getAuth()
  return google.sheets({ version: "v4", auth })
}

// ── Helpers ─────────────────────────────────────────────────

function rowToCliente(row: string[]): Cliente {
  return {
    id: row[0] ?? "",
    nombre: row[1] ?? "",
    apellido: row[2] ?? "",
    dni: row[3] ?? "",
    telefono: row[4] ?? "",
    email: row[5] ?? "",
    direccion: row[6] ?? "",
    localidad: row[7] ?? "",
    fecha_alta: row[8] ?? "",
    notas: row[9] ?? "",
  }
}

function rowToVentaMoto(row: string[]): VentaMoto {
  return {
    id: row[0] ?? "",
    cliente_id: row[1] ?? "",
    marca: row[2] ?? "",
    modelo: row[3] ?? "",
    anio: row[4] ?? "",
    patente: row[5] ?? "",
    precio_total: parseFloat(row[6]) || 0,
    entrega_inicial: parseFloat(row[7]) || 0,
    saldo_financiado: parseFloat(row[8]) || 0,
    cant_cuotas: parseInt(row[9]) || 0,
    monto_cuota: parseFloat(row[10]) || 0,
    dia_vencimiento: parseInt(row[11]) || 1,
    fecha_inicio: row[12] ?? "",
    estado: (row[13] as EstadoContrato) ?? "activo",
    notas: row[14] ?? "",
  }
}

function rowToPrestamo(row: string[]): Prestamo {
  return {
    id: row[0] ?? "",
    cliente_id: row[1] ?? "",
    monto_prestado: parseFloat(row[2]) || 0,
    interes_pct: parseFloat(row[3]) || 0,
    monto_total: parseFloat(row[4]) || 0,
    cant_cuotas: parseInt(row[5]) || 0,
    monto_cuota: parseFloat(row[6]) || 0,
    dia_vencimiento: parseInt(row[7]) || 1,
    fecha_inicio: row[8] ?? "",
    estado: (row[9] as EstadoContrato) ?? "activo",
    notas: row[10] ?? "",
  }
}

function rowToCuota(row: string[]): Cuota {
  return {
    id: row[0] ?? "",
    tipo: (row[1] as "moto" | "prestamo") ?? "moto",
    contrato_id: row[2] ?? "",
    nro_cuota: parseInt(row[3]) || 0,
    fecha_vencimiento: row[4] ?? "",
    monto: parseFloat(row[5]) || 0,
    estado: (row[6] as EstadoCuota) ?? "pendiente",
    fecha_pago: row[7] ?? "",
    monto_pagado: row[8] ? parseFloat(row[8]) : undefined,
  }
}

function rowToComprobante(row: string[]): Comprobante {
  return {
    id: row[0] ?? "",
    nro_comprobante: row[1] ?? "",
    tipo: row[2] as Comprobante["tipo"],
    contrato_id: row[3] ?? "",
    cuota_id: row[4] ?? "",
    fecha: row[5] ?? "",
    monto: parseFloat(row[6]) || 0,
    emitido_por: row[7] ?? "",
  }
}

async function nextId(sheets: ReturnType<typeof google.sheets>, tabName: string): Promise<string> {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${tabName}!A:A`,
  })
  const rows = (res.data.values ?? []).slice(1) // skip header
  if (rows.length === 0) return "1"
  const ids = rows.map(r => parseInt(r[0]) || 0).filter(n => n > 0)
  return String(Math.max(...ids) + 1)
}

// ── Cache: batchGet de todas las hojas en una sola llamada ──

async function _fetchAllSheets() {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.batchGet({
    spreadsheetId: SHEET_ID,
    ranges: ["Clientes!A:J", "VentasMoto!A:O", "Prestamos!A:K", "Cuotas!A:I", "Comprobantes!A:H"],
  })
  const vr = res.data.valueRanges ?? []
  return {
    clientes:      (vr[0]?.values ?? []).slice(1).filter(r => r[0]).map(rowToCliente),
    ventas:        (vr[1]?.values ?? []).slice(1).filter(r => r[0]).map(rowToVentaMoto),
    prestamos:     (vr[2]?.values ?? []).slice(1).filter(r => r[0]).map(rowToPrestamo),
    cuotas:        (vr[3]?.values ?? []).slice(1).filter(r => r[0]).map(rowToCuota),
    comprobantes:  (vr[4]?.values ?? []).slice(1).filter(r => r[0]).map(rowToComprobante),
  }
}

const fetchAllSheets = unstable_cache(
  _fetchAllSheets,
  ["all-sheets-data"],
  { tags: [SHEETS_CACHE_TAG], revalidate: 300 }
)

// ── Clientes ────────────────────────────────────────────────

export async function getClientes(): Promise<Cliente[]> {
  return (await fetchAllSheets()).clientes
}

export async function getCliente(id: string): Promise<Cliente | null> {
  return (await getClientes()).find(c => c.id === id) ?? null
}

export async function createCliente(
  data: Omit<Cliente, "id" | "fecha_alta">
): Promise<Cliente> {
  const sheets = await getSheets()
  const id = await nextId(sheets, "Clientes")
  const fecha_alta = new Date().toISOString().slice(0, 10)
  const row = [
    id,
    data.nombre,
    data.apellido,
    data.dni,
    data.telefono,
    data.email ?? "",
    data.direccion ?? "",
    data.localidad ?? "",
    fecha_alta,
    data.notas ?? "",
  ]
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: "Clientes!A:J",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  })
  return { ...data, id, fecha_alta }
}

export async function updateCliente(
  id: string,
  data: Partial<Omit<Cliente, "id" | "fecha_alta">>
): Promise<void> {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "Clientes!A:A",
  })
  const rows = res.data.values ?? []
  const rowIndex = rows.findIndex(r => r[0] === id)
  if (rowIndex === -1) throw new Error(`Cliente ${id} no encontrado`)
  const sheetRow = rowIndex + 1

  const current = await getCliente(id)
  if (!current) throw new Error(`Cliente ${id} no encontrado`)

  const updated = { ...current, ...data }
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `Clientes!A${sheetRow}:J${sheetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[
        updated.id, updated.nombre, updated.apellido, updated.dni,
        updated.telefono, updated.email ?? "", updated.direccion ?? "",
        updated.localidad ?? "", updated.fecha_alta, updated.notas ?? "",
      ]],
    },
  })
}

// ── Ventas de Moto ──────────────────────────────────────────

export async function getVentasMoto(): Promise<VentaMoto[]> {
  return (await fetchAllSheets()).ventas
}

export async function getVentaMoto(id: string): Promise<VentaMoto | null> {
  return (await getVentasMoto()).find(v => v.id === id) ?? null
}

export async function createVentaMoto(
  data: Omit<VentaMoto, "id">
): Promise<VentaMoto> {
  const sheets = await getSheets()
  const id = await nextId(sheets, "VentasMoto")
  const row = [
    id,
    data.cliente_id,
    data.marca,
    data.modelo,
    data.anio ?? "",
    data.patente ?? "",
    data.precio_total,
    data.entrega_inicial,
    data.saldo_financiado,
    data.cant_cuotas,
    data.monto_cuota,
    data.dia_vencimiento,
    data.fecha_inicio,
    data.estado,
    data.notas ?? "",
  ]
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: "VentasMoto!A:O",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  })
  return { ...data, id }
}

export async function updateVentaMotoEstado(
  id: string,
  estado: EstadoContrato
): Promise<void> {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "VentasMoto!A:A",
  })
  const rows = res.data.values ?? []
  const rowIndex = rows.findIndex(r => r[0] === id)
  if (rowIndex === -1) return
  const sheetRow = rowIndex + 1
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `VentasMoto!N${sheetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[estado]] },
  })
}

// ── Préstamos ───────────────────────────────────────────────

export async function getPrestamos(): Promise<Prestamo[]> {
  return (await fetchAllSheets()).prestamos
}

export async function getPrestamo(id: string): Promise<Prestamo | null> {
  return (await getPrestamos()).find(p => p.id === id) ?? null
}

export async function createPrestamo(
  data: Omit<Prestamo, "id">
): Promise<Prestamo> {
  const sheets = await getSheets()
  const id = await nextId(sheets, "Prestamos")
  const row = [
    id,
    data.cliente_id,
    data.monto_prestado,
    data.interes_pct,
    data.monto_total,
    data.cant_cuotas,
    data.monto_cuota,
    data.dia_vencimiento,
    data.fecha_inicio,
    data.estado,
    data.notas ?? "",
  ]
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: "Prestamos!A:K",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  })
  return { ...data, id }
}

export async function updatePrestamoEstado(
  id: string,
  estado: EstadoContrato
): Promise<void> {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "Prestamos!A:A",
  })
  const rows = res.data.values ?? []
  const rowIndex = rows.findIndex(r => r[0] === id)
  if (rowIndex === -1) return
  const sheetRow = rowIndex + 1
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `Prestamos!J${sheetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[estado]] },
  })
}

// ── Cuotas ──────────────────────────────────────────────────

export async function getCuotas(): Promise<Cuota[]> {
  return (await fetchAllSheets()).cuotas
}

export async function getCuotasByContrato(
  tipo: "moto" | "prestamo",
  contratoId: string
): Promise<Cuota[]> {
  return (await getCuotas())
    .filter(c => c.tipo === tipo && c.contrato_id === contratoId)
    .sort((a, b) => a.nro_cuota - b.nro_cuota)
}

export async function createCuotas(cuotas: Omit<Cuota, "id">[]): Promise<void> {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "Cuotas!A:A",
  })
  const existingRows = (res.data.values ?? []).slice(1).filter(r => r[0])
  const baseId = existingRows.length === 0
    ? 1
    : Math.max(...existingRows.map(r => parseInt(r[0]) || 0)) + 1

  const rows = cuotas.map((c, i) => [
    String(baseId + i),
    c.tipo,
    c.contrato_id,
    c.nro_cuota,
    c.fecha_vencimiento,
    c.monto,
    c.estado,
    "",
    "",
  ])

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: "Cuotas!A:I",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: rows },
  })
}

export async function pagarCuota(
  id: string,
  montoPagado: number,
  fechaPago: string
): Promise<void> {
  const sheets = await getSheets()
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "Cuotas!A:A",
  })
  const rows = res.data.values ?? []
  const rowIndex = rows.findIndex(r => r[0] === id)
  if (rowIndex === -1) throw new Error(`Cuota ${id} no encontrada`)
  const sheetRow = rowIndex + 1
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `Cuotas!G${sheetRow}:I${sheetRow}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [["pagada", fechaPago, montoPagado]] },
  })
}

export async function syncCuotasVencidas(): Promise<number> {
  const sheets = await getSheets()
  const all = await getCuotas()
  const hoy = new Date().toISOString().slice(0, 10)

  const vencidas = all.filter(
    c => c.estado === "pendiente" && c.fecha_vencimiento < hoy
  )

  if (vencidas.length === 0) return 0

  // Obtener mapa de ID a rowIndex
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: "Cuotas!A:A",
  })
  const allRows = res.data.values ?? []

  const requests = vencidas
    .map(c => {
      const rowIndex = allRows.findIndex(r => r[0] === c.id)
      if (rowIndex === -1) return null
      return {
        range: `Cuotas!G${rowIndex + 1}`,
        values: [["vencida"]],
      }
    })
    .filter(Boolean) as { range: string; values: string[][] }[]

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: requests,
    },
  })

  // Actualizar contratos en mora
  const contratosMota = new Set<string>()
  vencidas.forEach(c => contratosMota.add(`${c.tipo}:${c.contrato_id}`))

  for (const key of contratosMota) {
    const [tipo, id] = key.split(":")
    if (tipo === "moto") await updateVentaMotoEstado(id, "mora")
    else await updatePrestamoEstado(id, "mora")
  }

  return vencidas.length
}

// ── Comprobantes ────────────────────────────────────────────

export async function getComprobantes(): Promise<Comprobante[]> {
  return (await fetchAllSheets()).comprobantes
}

export async function getComprobante(id: string): Promise<Comprobante | null> {
  return (await getComprobantes()).find(c => c.id === id) ?? null
}

export async function createComprobante(
  data: Omit<Comprobante, "id" | "nro_comprobante">
): Promise<Comprobante> {
  const sheets = await getSheets()

  // Obtener todos los comprobantes para calcular el siguiente número
  const existing = await getComprobantes()
  const existingOfType = existing.filter(c => c.tipo === data.tipo)

  const prefixes: Record<string, string> = {
    recibo_cuota: "REC",
    contrato_moto: "CVT",
    contrato_prestamo: "CPR",
  }
  const prefix = prefixes[data.tipo] ?? "DOC"
  const nextNum = existingOfType.length + 1
  const nro_comprobante = `${prefix}-${String(nextNum).padStart(6, "0")}`

  const id = await nextId(sheets, "Comprobantes")
  const row = [
    id,
    nro_comprobante,
    data.tipo,
    data.contrato_id,
    data.cuota_id ?? "",
    data.fecha,
    data.monto,
    data.emitido_por,
  ]

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: "Comprobantes!A:H",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  })

  return { ...data, id, nro_comprobante }
}
