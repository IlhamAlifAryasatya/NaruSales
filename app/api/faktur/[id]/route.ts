import { db } from "@/lib/db";
import { invoiceToPdf } from "@/lib/export/invoice-pdf";
import { fileResponse } from "@/lib/export/response";
import { getSale } from "@/lib/services/sale-queries";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: Request, { params }: RouteContext<"/api/faktur/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan login", { status: 401 });
  const sale = await getSale(db, user, (await params).id);
  if (!sale) return new Response("Faktur tidak ditemukan", { status: 404 });
  const query = new URL(request.url).searchParams;
  const format = query.get("format") === "struk" ? "struk" : "a4";
  return fileResponse(await invoiceToPdf(sale, format), sale.invoiceNumber, "pdf", query.has("unduh"));
}
