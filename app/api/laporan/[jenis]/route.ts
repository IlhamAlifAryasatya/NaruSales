import { resolveRange, today } from "@/lib/dates";
import { db } from "@/lib/db";
import { reportToExcel } from "@/lib/export/excel";
import { reportToPdf } from "@/lib/export/report-pdf";
import { fileResponse } from "@/lib/export/response";
import { isReportKind } from "@/lib/report-types";
import { buildReport } from "@/lib/services/reports";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: Request, { params }: RouteContext<"/api/laporan/[jenis]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan login", { status: 401 });
  if (user.role !== "ADMIN") return new Response("Laporan khusus admin", { status: 403 });
  const { jenis } = await params;
  if (!isReportKind(jenis)) return new Response("Laporan tidak ditemukan", { status: 404 });
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const report = await buildReport(db, jenis, resolveRange(query));
  const period = report.range ? `${report.range.from}_${report.range.to}` : today();
  const name = `laporan-${jenis}_${period}`;
  return query.format === "xlsx"
    ? fileResponse(await reportToExcel(report), name, "xlsx", true)
    : fileResponse(await reportToPdf(report), name, "pdf", true);
}
