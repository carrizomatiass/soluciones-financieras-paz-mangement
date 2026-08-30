import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { auth } from "@/auth"
import { updateCliente, SHEETS_CACHE_TAG } from "@/lib/sheets"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  await updateCliente(id, body)
  revalidateTag(SHEETS_CACHE_TAG, { expire: 0 })
  return NextResponse.json({ ok: true })
}
