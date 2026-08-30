import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { createCliente, SHEETS_CACHE_TAG } from "@/lib/sheets"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const body = await req.json()
  const cliente = await createCliente(body)
  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json(cliente, { status: 201 })
}
