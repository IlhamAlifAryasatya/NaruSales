import { ChartColumn, FileSpreadsheet, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RangeFilter } from "@/components/range-filter";
import { buttonVariants } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Table, Td, Th, numeric } from "@/components/ui/display";
import { resolveRange } from "@/lib/dates";
import { db } from "@/lib/db";
import { rangeLabel } from "@/lib/export/range-label";
import { REPORTS, formatCell, isNumeric, isReportKind, type ReportKind } from "@/lib/report-types";
import { buildReport } from "@/lib/services/reports";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Laporan" };

export default async function ReportPage({ searchParams }: PageProps<"/laporan">) {
  await requireAdmin();
  const params = await searchParams;
  const kind = isReportKind(params.jenis) ? params.jenis : "ringkasan";
  const range = resolveRange(params);
  const report = await buildReport(db, kind, range);
  const query = (extra: Record<string, string>) =>
    new URLSearchParams({ rentang: range.preset, dari: range.from, sampai: range.to, ...extra });
  return (
    <>
      <PageHeader title="Laporan Penjualan" description={rangeLabel(report)}>
        <a href={`/api/laporan/${kind}?${query({ format: "xlsx" })}`} className={buttonVariants({ variant: "outline" })}><FileSpreadsheet /> Excel</a>
        <a href={`/api/laporan/${kind}?${query({ format: "pdf" })}`} className={buttonVariants({ variant: "outline" })}><FileText /> PDF</a>
      </PageHeader>
      <nav aria-label="Jenis laporan" className="mb-4 flex gap-1 overflow-x-auto border-b">
        {(Object.keys(REPORTS) as ReportKind[]).map((key) => (
          <Link
            key={key}
            href={`/laporan?${query({ jenis: key })}`}
            aria-current={key === kind ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border-b-2 px-3 py-2.5 font-semibold",
              key === kind ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {REPORTS[key]}
          </Link>
        ))}
      </nav>
      {report.range && <div className="mb-4"><RangeFilter preset={range.preset} from={range.from} to={range.to} /></div>}
      {report.summary.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
          {report.summary.map((item) => (
            <Card key={item.label} className="p-4">
              <p className="text-muted">{item.label}</p>
              <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">{formatCell(item.value, item.type)}</p>
            </Card>
          ))}
        </div>
      )}
      <Card>
        {report.rows.length === 0 ? (
          <EmptyState icon={ChartColumn} title={kind === "piutang" ? "Semua faktur sudah lunas" : "Belum ada penjualan di periode ini"} />
        ) : (
          <Table>
            <thead>
              <tr>{report.columns.map((c) => <Th key={c.key} className={cn(isNumeric(c.type) && "text-right")}>{c.label}</Th>)}</tr>
            </thead>
            <tbody>
              {report.rows.map((row, index) => (
                <tr key={index} className="hover:bg-hover">
                  {report.columns.map((c) => (
                    <Td key={c.key} className={cn(isNumeric(c.type) && numeric, c.type === "date" && "whitespace-nowrap")}>{formatCell(row[c.key], c.type)}</Td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-hover font-bold">
                {report.columns.map((c, i) => (
                  <Td key={c.key} className={cn(isNumeric(c.type) && numeric)}>
                    {i === 0 ? "Total" : report.totals[c.key] === undefined ? "" : formatCell(report.totals[c.key], c.type)}
                  </Td>
                ))}
              </tr>
            </tfoot>
          </Table>
        )}
      </Card>
    </>
  );
}
