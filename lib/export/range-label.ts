import { formatDate, startOfDay } from "@/lib/dates";
import type { Report } from "@/lib/report-types";

export function rangeLabel({ range }: Pick<Report, "range">) {
  if (!range) return `Posisi per ${formatDate(new Date())}`;
  const from = formatDate(startOfDay(range.from));
  return range.from === range.to ? `Periode ${from}` : `Periode ${from} s/d ${formatDate(startOfDay(range.to))}`;
}
