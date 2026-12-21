import { formatDate, type DayRange } from "./dates";
import { formatNumber, formatRupiah } from "./money";

export const REPORTS = {
  ringkasan: "Ringkasan",
  produk: "Produk",
  treatment: "Treatment",
  pelanggan: "Per Pelanggan",
  piutang: "Piutang Belum Lunas",
} as const;
export type ReportKind = keyof typeof REPORTS;
export const isReportKind = (value: unknown): value is ReportKind =>
  typeof value === "string" && Object.hasOwn(REPORTS, value);

export type Cell = string | number | Date | null | undefined;
export type CellType = "text" | "number" | "money" | "date";
/** `width` adalah perbandingan lebar kolom di PDF dan Excel (bawaan 1). */
export type ReportColumn = { key: string; label: string; type: CellType; width?: number };
export type ReportRow = Record<string, Cell>;

/** Satu bentuk data untuk layar, Excel, dan PDF, jadi angkanya pasti sama. */
export type Report = {
  kind: ReportKind;
  title: string;
  /** null = posisi saat ini, tidak memakai rentang tanggal */
  range: DayRange | null;
  summary: { label: string; value: number; type: "number" | "money" }[];
  columns: ReportColumn[];
  rows: ReportRow[];
  totals: ReportRow;
};

export const isNumeric = (type: CellType) => type === "number" || type === "money";

export function formatCell(value: Cell, type: CellType) {
  if (value === null || value === undefined || value === "") return "-";
  if (value instanceof Date) return formatDate(value);
  if (typeof value === "string") return value;
  return type === "money" ? formatRupiah(value) : formatNumber(value);
}
