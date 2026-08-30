import { google } from "googleapis"
import { readFileSync } from "fs"
import { fileURLToPath } from "url"
import path from "path"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Parse multi-line .env.local
function parseEnv(filePath) {
  const content = readFileSync(filePath, "utf-8")
  const env = {}
  let pos = 0
  while (pos < content.length) {
    while (pos < content.length && "\n\r ".includes(content[pos])) pos++
    if (pos >= content.length) break
    if (content[pos] === "#") {
      while (pos < content.length && content[pos] !== "\n") pos++
      continue
    }
    const keyStart = pos
    while (pos < content.length && content[pos] !== "=" && content[pos] !== "\n") pos++
    if (pos >= content.length || content[pos] !== "=") {
      while (pos < content.length && content[pos] !== "\n") pos++
      continue
    }
    const key = content.slice(keyStart, pos).trim()
    pos++ // skip '='
    let value = ""
    if (pos < content.length && content[pos] === '"') {
      pos++ // skip opening quote
      while (pos < content.length && content[pos] !== '"') value += content[pos++]
      if (pos < content.length) pos++ // skip closing quote
    } else {
      const vs = pos
      while (pos < content.length && content[pos] !== "\n" && content[pos] !== "\r") pos++
      value = content.slice(vs, pos).trim()
    }
    if (key) env[key] = value
  }
  return env
}

const env = parseEnv(path.join(__dirname, "..", ".env.local"))
const SHEET_ID = env.GOOGLE_SHEET_ID

const authClient = new google.auth.GoogleAuth({
  credentials: {
    client_email: env.GOOGLE_CLIENT_EMAIL,
    private_key: env.GOOGLE_PRIVATE_KEY,
  },
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
})
const sheets = google.sheets({ version: "v4", auth: authClient })

function addMonths(dateStr, n) {
  const d = new Date(dateStr + "T12:00:00Z")
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}

// ──────────────────────────────────────────────────────────────
// CLIENTES
// [id, nombre, apellido, dni, telefono, email, direccion, localidad, fecha_alta, notas]
// ──────────────────────────────────────────────────────────────
const CLIENTES = [
  [1,"Juan","Pérez","30123456","3512001122","juan.perez@gmail.com","Av. San Martín 123","Córdoba","2024-01-15","Cliente frecuente"],
  [2,"María","González","28456789","3513002233","mgonzalez@hotmail.com","Belgrano 456","Córdoba","2024-02-20",""],
  [3,"Carlos","Rodríguez","32789012","3514003344","","Sarmiento 789","Villa Carlos Paz","2024-03-10",""],
  [4,"Ana","Fernández","35012345","3515004455","ana.f@gmail.com","Mitre 321","Jesús María","2024-04-05","Referida por Juan Pérez"],
  [5,"Luis","Martínez","27345678","3516005566","","Rivadavia 654","Alta Gracia","2024-05-12",""],
  [6,"Claudia","López","33678901","3517006677","claudia.l@outlook.com","Colón 987","Córdoba","2024-06-18",""],
  [7,"Roberto","Díaz","29901234","3518007788","","Urquiza 147","Río Ceballos","2024-07-22",""],
  [8,"Valeria","Sánchez","31234567","3519008899","val.sanchez@gmail.com","Independencia 258","Córdoba","2024-08-30",""],
  [9,"Marcelo","Torres","34567890","3511009900","","9 de Julio 369","Villa María","2024-09-15",""],
  [10,"Florencia","Romero","26890123","3512110011","flor.romero@gmail.com","Pueyrredón 741","Córdoba","2024-10-08",""],
]

// ──────────────────────────────────────────────────────────────
// VENTAS MOTO
// [id, cliente_id, marca, modelo, anio, patente, precio_total, entrega_inicial,
//  saldo_financiado, cant_cuotas, monto_cuota, dia_vencimiento, fecha_inicio, estado, notas]
// ──────────────────────────────────────────────────────────────
const VENTAS_MOTO = [
  // VM1 activo: 3 cuotas pagadas, resto pendiente
  [1,1,"Zanella","Due 150cc","2023","ABC123",2100000,400000,1700000,12,141667,10,"2026-06-10","activo",""],
  // VM2 mora: 2 pagadas, 4 vencidas sin pagar
  [2,2,"Honda","Wave 110","2022","DEF456",1800000,300000,1500000,10,150000,15,"2026-03-15","mora",""],
  // VM3 activo: 1 cuota pagada, resto pendiente
  [3,3,"Motomel","Skua 250","2024","GHI789",3200000,700000,2500000,18,138889,1,"2026-08-01","activo",""],
  // VM4 activo: contrato nuevo, sin cuotas vencidas aún
  [4,4,"Yamaha","FZ 2.0","2024","JKL012",4500000,1500000,3000000,12,250000,1,"2026-09-01","activo","Venta nueva"],
  // VM5 cancelado: todas las cuotas pagadas
  [5,5,"Guerrero","Trip 150cc","2022","MNO345",1500000,200000,1300000,6,216667,10,"2025-10-10","cancelado","Contrato finalizado"],
  // VM6 mora: 2 pagadas, 5 vencidas
  [6,6,"Corven","Mirage 150R","2023","PQR678",1900000,350000,1550000,8,193750,25,"2026-02-25","mora",""],
]

// ──────────────────────────────────────────────────────────────
// PRÉSTAMOS
// [id, cliente_id, monto_prestado, interes_pct, monto_total, cant_cuotas,
//  monto_cuota, dia_vencimiento, fecha_inicio, estado, notas]
// ──────────────────────────────────────────────────────────────
const PRESTAMOS = [
  // P1 activo: 2 cuotas pagadas
  [1,7,500000,35,675000,6,112500,10,"2026-07-10","activo",""],
  // P2 mora: 2 pagadas, 3 vencidas
  [2,8,800000,40,1120000,8,140000,15,"2026-04-15","mora",""],
  // P3 cancelado: todas pagadas
  [3,9,300000,30,390000,3,130000,5,"2026-01-05","cancelado","Cancelado al día"],
  // P4 activo: préstamo nuevo
  [4,10,1200000,45,1740000,12,145000,5,"2026-09-05","activo","Préstamo nuevo"],
  // P5 mora: 2 pagadas, 2 vencidas
  [5,1,600000,35,810000,6,135000,10,"2026-05-10","mora",""],
]

// ──────────────────────────────────────────────────────────────
// CUOTAS (generadas)
// ──────────────────────────────────────────────────────────────
function genCuotas(tipo, contratoId, total, monto, inicio, pagadas, vencidas) {
  return Array.from({ length: total }, (_, i) => ({
    tipo,
    contratoId: String(contratoId),
    nro: i + 1,
    fecha: addMonths(inicio, i),
    monto,
    estado: i < pagadas ? "pagada" : i < pagadas + vencidas ? "vencida" : "pendiente",
    fechaPago: i < pagadas ? addMonths(inicio, i) : "",
    montoPagado: i < pagadas ? monto : "",
  }))
}

const allCuotas = [
  ...genCuotas("moto", 1, 12, 141667, "2026-06-10", 3, 0),
  ...genCuotas("moto", 2, 10, 150000, "2026-03-15", 2, 4),
  ...genCuotas("moto", 3, 18, 138889, "2026-08-01", 1, 0),
  ...genCuotas("moto", 4, 12, 250000, "2026-09-01", 0, 0),
  ...genCuotas("moto", 5,  6, 216667, "2025-10-10", 6, 0),
  ...genCuotas("moto", 6,  8, 193750, "2026-02-25", 2, 5),
  ...genCuotas("prestamo", 1,  6, 112500, "2026-07-10", 2, 0),
  ...genCuotas("prestamo", 2,  8, 140000, "2026-04-15", 2, 3),
  ...genCuotas("prestamo", 3,  3, 130000, "2026-01-05", 3, 0),
  ...genCuotas("prestamo", 4, 12, 145000, "2026-09-05", 0, 0),
  ...genCuotas("prestamo", 5,  6, 135000, "2026-05-10", 2, 2),
]

// Assign sequential IDs
const CUOTAS = allCuotas.map((c, i) => [
  i + 1, c.tipo, c.contratoId, c.nro, c.fecha, c.monto, c.estado, c.fechaPago, c.montoPagado,
])

// ──────────────────────────────────────────────────────────────
// COMPROBANTES
// [id, nro_comprobante, tipo, contrato_id, cuota_id, fecha, monto, emitido_por]
// ──────────────────────────────────────────────────────────────
const COMP = []
let cid = 1, cvtN = 0, cprN = 0, recN = 0

for (const vm of VENTAS_MOTO) {
  COMP.push([cid++, `CVT-${String(++cvtN).padStart(6,"0")}`, "contrato_moto", String(vm[0]), "", vm[12], vm[6], "Administrador"])
}
for (const p of PRESTAMOS) {
  COMP.push([cid++, `CPR-${String(++cprN).padStart(6,"0")}`, "contrato_prestamo", String(p[0]), "", p[8], p[4], "Administrador"])
}
allCuotas.forEach((c, i) => {
  if (c.estado === "pagada") {
    COMP.push([cid++, `REC-${String(++recN).padStart(6,"0")}`, "recibo_cuota", c.contratoId, i + 1, c.fechaPago, c.monto, "Administrador"])
  }
})

// ──────────────────────────────────────────────────────────────
// WRITE
// ──────────────────────────────────────────────────────────────
const TABS = {
  Clientes:     ["id","nombre","apellido","dni","telefono","email","direccion","localidad","fecha_alta","notas"],
  VentasMoto:   ["id","cliente_id","marca","modelo","anio","patente","precio_total","entrega_inicial","saldo_financiado","cant_cuotas","monto_cuota","dia_vencimiento","fecha_inicio","estado","notas"],
  Prestamos:    ["id","cliente_id","monto_prestado","interes_pct","monto_total","cant_cuotas","monto_cuota","dia_vencimiento","fecha_inicio","estado","notas"],
  Cuotas:       ["id","tipo","contrato_id","nro_cuota","fecha_vencimiento","monto","estado","fecha_pago","monto_pagado"],
  Comprobantes: ["id","nro_comprobante","tipo","contrato_id","cuota_id","fecha","monto","emitido_por"],
}

async function ensureTabs() {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID })
  const existing = new Set(meta.data.sheets.map(s => s.properties.title))
  const missing = Object.keys(TABS).filter(t => !existing.has(t))
  if (missing.length === 0) return

  console.log(`  Creando tabs faltantes: ${missing.join(", ")}`)
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: { requests: missing.map(title => ({ addSheet: { properties: { title } } })) },
  })
  // Write headers for new tabs
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: missing.map(t => ({ range: `${t}!A1`, values: [TABS[t]] })),
    },
  })
}

async function clearTab(range) {
  try {
    await sheets.spreadsheets.values.clear({ spreadsheetId: SHEET_ID, range })
  } catch { /* tab vacío o inexistente */ }
}

async function run() {
  console.log("Verificando y creando tabs faltantes...")
  await ensureTabs()

  console.log("Limpiando datos existentes (conservando encabezados)...")
  await clearTab("Clientes!A2:J1000")
  await clearTab("VentasMoto!A2:O1000")
  await clearTab("Prestamos!A2:K1000")
  await clearTab("Cuotas!A2:I1000")
  await clearTab("Comprobantes!A2:H1000")

  console.log("Insertando datos de prueba...")
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: [
        { range: "Clientes!A2",     values: CLIENTES    },
        { range: "VentasMoto!A2",   values: VENTAS_MOTO },
        { range: "Prestamos!A2",    values: PRESTAMOS   },
        { range: "Cuotas!A2",       values: CUOTAS      },
        { range: "Comprobantes!A2", values: COMP        },
      ],
    },
  })

  console.log(`✓ ${CLIENTES.length} clientes`)
  console.log(`✓ ${VENTAS_MOTO.length} ventas de moto`)
  console.log(`✓ ${PRESTAMOS.length} préstamos`)
  console.log(`✓ ${CUOTAS.length} cuotas (${allCuotas.filter(c=>c.estado==="pagada").length} pagadas, ${allCuotas.filter(c=>c.estado==="vencida").length} vencidas, ${allCuotas.filter(c=>c.estado==="pendiente").length} pendientes)`)
  console.log(`✓ ${COMP.length} comprobantes (${cvtN} contratos moto, ${cprN} contratos préstamo, ${recN} recibos)`)
  console.log("\n✅ Datos cargados correctamente.")
}

run().catch(err => {
  console.error("Error:", err.message ?? err)
  process.exit(1)
})
