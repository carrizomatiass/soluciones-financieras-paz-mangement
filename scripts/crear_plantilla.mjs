import ExcelJS from "exceljs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(__dirname, "..", "plantilla_paz_gestion.xlsx")

const wb = new ExcelJS.Workbook()
wb.creator = "Paz Gestión"
wb.created = new Date()

const NAVY = "1B3D6F"
const WHITE = "FFFFFF"
const EXAMPLE_BG = "EFF3FB"
const EXAMPLE_FG = "5C6580"

function makeSheet(name, headers, example, widths) {
  const ws = wb.addWorksheet(name)

  // Header row
  ws.addRow(headers)
  const headerRow = ws.getRow(1)
  headerRow.height = 28
  headerRow.eachCell(cell => {
    cell.font = { name: "Arial", bold: true, color: { argb: "FF" + WHITE }, size: 10 }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + NAVY } }
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true }
    cell.border = {
      top:    { style: "thin", color: { argb: "FFD0D5E8" } },
      left:   { style: "thin", color: { argb: "FFD0D5E8" } },
      bottom: { style: "thin", color: { argb: "FFD0D5E8" } },
      right:  { style: "thin", color: { argb: "FFD0D5E8" } },
    }
  })

  // Example row
  ws.addRow(example)
  const exRow = ws.getRow(2)
  exRow.height = 16
  exRow.eachCell(cell => {
    cell.font = { name: "Arial", italic: true, color: { argb: "FF" + EXAMPLE_FG }, size: 9 }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + EXAMPLE_BG.replace("#","") } }
    cell.alignment = { horizontal: "left", vertical: "middle" }
    cell.border = {
      top:    { style: "thin", color: { argb: "FFD0D5E8" } },
      left:   { style: "thin", color: { argb: "FFD0D5E8" } },
      bottom: { style: "thin", color: { argb: "FFD0D5E8" } },
      right:  { style: "thin", color: { argb: "FFD0D5E8" } },
    }
  })

  // Column widths
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w })

  // Freeze header
  ws.views = [{ state: "frozen", ySplit: 1 }]

  return ws
}

// ── 1. Clientes ──────────────────────────────────────────────────────────
makeSheet(
  "Clientes",
  ["id", "nombre", "apellido", "dni", "telefono", "email", "direccion", "localidad", "fecha_alta", "notas"],
  ["1", "Juan", "Pérez", "30123456", "3512001122", "juan@mail.com", "San Martín 123", "Córdoba", "2024-01-15", "Ejemplo — eliminar antes de usar"],
  [6, 14, 16, 12, 14, 24, 24, 16, 13, 30]
)

// ── 2. VentasMoto ────────────────────────────────────────────────────────
makeSheet(
  "VentasMoto",
  ["id","cliente_id","marca","modelo","anio","patente","precio_total","entrega_inicial","saldo_financiado","cant_cuotas","monto_cuota","dia_vencimiento","fecha_inicio","estado","notas"],
  ["1","1","Zanella","Due 150cc","2023","ABC123",1800000,300000,1500000,12,125000,10,"2024-02-10","activo","Ejemplo — eliminar antes de usar"],
  [6,10,14,16,7,10,14,14,16,11,12,14,14,10,28]
)

// ── 3. Prestamos ─────────────────────────────────────────────────────────
makeSheet(
  "Prestamos",
  ["id","cliente_id","monto_prestado","interes_pct","monto_total","cant_cuotas","monto_cuota","dia_vencimiento","fecha_inicio","estado","notas"],
  ["1","1",500000,30,650000,6,108333,10,"2024-02-10","activo","Ejemplo — eliminar antes de usar"],
  [6,10,14,12,14,11,13,14,14,10,28]
)

// ── 4. Cuotas ────────────────────────────────────────────────────────────
makeSheet(
  "Cuotas",
  ["id","tipo","contrato_id","nro_cuota","fecha_vencimiento","monto","estado","fecha_pago","monto_pagado"],
  ["1","moto","1",1,"2024-02-10",125000,"pendiente","",""],
  [6,10,11,10,16,12,12,14,13]
)

// ── 5. Comprobantes ──────────────────────────────────────────────────────
makeSheet(
  "Comprobantes",
  ["id","nro_comprobante","tipo","contrato_id","cuota_id","fecha","monto","emitido_por"],
  ["1","CVT-000001","contrato_moto","1","","2024-01-15",1800000,"Administrador"],
  [6,16,20,11,10,13,14,18]
)

// ── Hoja Instructivo ─────────────────────────────────────────────────────
const wsInfo = wb.addWorksheet("INSTRUCCIONES")
wsInfo.properties.tabColor = { argb: "FFE8601A" }
wsInfo.views = [{ showGridLines: false }]
wsInfo.getColumn(1).width = 72

const lines = [
  { text: "INSTRUCCIONES DE USO", bold: true, size: 12, color: NAVY },
  { text: "" },
  { text: "1. Eliminá la fila de ejemplo (fila 2) de CADA tab antes de importar." },
  { text: "2. Importá este archivo en Google Sheets:" },
  { text: "   Archivo → Importar → Subir archivo → Reemplazar hoja de cálculo." },
  { text: "3. Compartí la planilla con la service account (permiso: Editor):" },
  { text: "   expense-api-sheet@video-browser-359614.iam.gserviceaccount.com" },
  { text: "" },
  { text: "4. Copiá el Sheet ID de la URL y pegalo en .env.local" },
  { text: "   https://docs.google.com/spreadsheets/d/  [ESTE-ES-EL-ID]  /edit" },
  { text: "" },
  { text: "VALORES VÁLIDOS POR COLUMNA", bold: true, size: 11, color: NAVY },
  { text: "" },
  { text: "VentasMoto / Prestamos — columna 'estado':    activo | mora | cancelado" },
  { text: "Cuotas — columna 'tipo':                      moto | prestamo" },
  { text: "Cuotas — columna 'estado':                    pendiente | pagada | vencida" },
  { text: "Comprobantes — columna 'tipo':                recibo_cuota | contrato_moto | contrato_prestamo" },
  { text: "" },
  { text: "⚠  No cambiar los nombres de los tabs ni el orden de las columnas.", bold: true, color: "C93030" },
  { text: "⚠  Las ids son auto-incrementales — la app las asigna sola al crear registros.", color: "C93030" },
]

lines.forEach((line, i) => {
  const row = wsInfo.getRow(i + 1)
  row.height = line.bold ? 22 : 18
  const cell = row.getCell(1)
  cell.value = line.text
  cell.font = {
    name: "Arial",
    bold: line.bold ?? false,
    size: line.size ?? 10,
    color: { argb: "FF" + (line.color ?? "18202E") },
  }
  cell.alignment = { horizontal: "left", vertical: "middle" }
})

// Move INSTRUCCIONES to first position
const sheets = wb.worksheets
const infoIdx = sheets.indexOf(wsInfo)
if (infoIdx > 0) {
  wb._worksheets.splice(infoIdx, 1)
  wb._worksheets.splice(1, 0, wsInfo)
}

await wb.xlsx.writeFile(OUT)
console.log("Guardado:", OUT)
