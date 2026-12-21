import { db } from "@/lib/db";
import { getProof } from "@/lib/services/proofs";
import { getCurrentUser } from "@/lib/session";

export async function GET(_request: Request, { params }: RouteContext<"/api/bukti/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan login", { status: 401 });
  const image = await getProof(db, user, (await params).id);
  if (!image) return new Response("Bukti tidak ditemukan", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" },
  });
}
