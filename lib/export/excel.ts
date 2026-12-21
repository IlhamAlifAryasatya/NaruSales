import ExcelJS from "exceljs";
import { formatDate, toDay } from "@/lib/dates";
import { isNumeric, type Cell, type Report } from "@/lib/report-types";
import { STORE } from "@/lib/store";
import { rangeLabel } from "./range-label";

const FORMAT = { money: '"Rp "#,##0;-"Rp "#,##0', number: "#,##0", date: "dd/mm/yyyy", text: "@" };

/** Excel tidak mengenal zona waktu, jadi simpan tanggal WIB sebagai tengah malam UTC. */
const toExcel = (value: Cell) => (value instanceof Date ? new Date(`${toDay(value)}T00:00:00Z`) : (value ?? null));

export async function reportToExcel(report: Report) {
  const book = new ExcelJS.Workbook();
  book.creator = STORE.name;
  const sheet = book.addWorksheet("Laporan");
  sheet.addRow([STORE.name]).font = { bold: true, size: 14 };
  sheet.addRow([report.title]).font = { bold: true, size: 12 };
  sheet.addRow([rangeLabel(report)]);
  sheet.addRow([]);

  for (const { label, value, type } of report.summary) {
    const row = sheet.addRow([label, value]);
    row.getCell(2).numFmt = FORMAT[type];
    row.font = { bold: true };
  }
  if (report.summary.length) sheet.addRow([]);

  const header = sheet.addRow(report.columns.map((c) => c.label));
  header.eachCell((cell, index) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D5FD1" } };
    cell.alignment = { horizontal: isNumeric(report.columns[index - 1].type) ? "right" : "left" };
  });
  sheet.views = [{ state: "frozen", ySplit: header.number }];

  for (const row of report.rows) sheet.addRow(report.columns.map((c) => toExcel(row[c.key])));
  const totals = sheet.addRow(report.columns.map((c, i) => (i === 0 ? "TOTAL" : toExcel(report.totals[c.key]))));
  totals.font = { bold: true };
  totals.eachCell((cell) => (cell.border = { top: { style: "thin" } }));

  report.columns.forEach((column, index) => {
    const target = sheet.getColumn(index + 1);
    target.width = Math.max(16, 16 * (column.width ?? 1));
    for (let r = header.number + 1; r <= totals.number; r++) {
      sheet.getCell(r, index + 1).numFmt = FORMAT[column.type];
    }
  });
  sheet.addRow([]);
  sheet.addRow([`Dicetak ${formatDate(new Date())}`]);
  return Buffer.from(await book.xlsx.writeBuffer());
}
