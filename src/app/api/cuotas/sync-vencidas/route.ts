import { NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { syncCuotasVencidas, SHEETS_CACHE_TAG } from "@/lib/sheets"

export async function POST() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const count = await syncCuotasVencidas()
  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json({ actualizadas: count })
}
