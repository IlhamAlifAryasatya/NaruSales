import { Document, Page, StyleSheet, Text, View, renderToBuffer, type Styles } from "@react-pdf/renderer";
import { formatDateTime } from "@/lib/dates";
import { formatCell, isNumeric, type Report, type ReportRow } from "@/lib/report-types";
import { STORE } from "@/lib/store";
import { rangeLabel } from "./range-label";

const s = StyleSheet.create({
  page: { padding: 32, paddingBottom: 48, fontFamily: "Helvetica", fontSize: 9, color: "#16213a" },
  store: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  title: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 6 },
  period: { marginTop: 3, marginBottom: 14, color: "#5b6780" },
  summary: { flexDirection: "row", gap: 24, marginBottom: 14 },
  summaryValue: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 3 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#dfe4ed", paddingVertical: 5 },
  header: { backgroundColor: "#1d5fd1", color: "#ffffff", fontFamily: "Helvetica-Bold" },
  totals: { fontFamily: "Helvetica-Bold", borderTopWidth: 1, borderColor: "#16213a" },
  footer: { position: "absolute", bottom: 22, left: 32, right: 32, flexDirection: "row", justifyContent: "space-between", color: "#5b6780", fontSize: 8 },
});

function Row({ report, row, style }: { report: Report; row: ReportRow | "header" | "totals"; style?: Styles[string] }) {
  return (
    <View style={style ? [s.row, style] : s.row} wrap={false} fixed={row === "header"}>
      {report.columns.map((c, i) => {
        const total = row === "totals" ? report.totals[c.key] : undefined;
        const text =
          row === "header" ? c.label
          : row === "totals" ? (i === 0 ? "TOTAL" : total === undefined ? "" : formatCell(total, c.type))
          : formatCell(row[c.key], c.type);
        return (
          <Text key={c.key} style={{ flexGrow: c.width ?? 1, flexBasis: 0, paddingHorizontal: 4, textAlign: isNumeric(c.type) ? "right" : "left" }}>
            {text}
          </Text>
        );
      })}
    </View>
  );
}

export function reportToPdf(report: Report) {
  return renderToBuffer(
    <Document title={report.title} creator={STORE.name}>
      <Page size="A4" orientation={report.columns.length > 6 ? "landscape" : "portrait"} style={s.page}>
        <Text style={s.store}>{STORE.name}</Text>
        <Text style={s.title}>{report.title}</Text>
        <Text style={s.period}>{rangeLabel(report)}</Text>
        {report.summary.length > 0 && (
          <View style={s.summary}>
            {report.summary.map((item) => (
              <View key={item.label}>
                <Text>{item.label}</Text>
                <Text style={s.summaryValue}>{formatCell(item.value, item.type)}</Text>
              </View>
            ))}
          </View>
        )}
        <Row report={report} row="header" style={s.header} />
        {report.rows.map((row, i) => <Row key={i} report={report} row={row} />)}
        {report.rows.length === 0 && <Text style={{ padding: 12 }}>Tidak ada data.</Text>}
        <Row report={report} row="totals" style={s.totals} />
        <View style={s.footer} fixed>
          <Text>Dicetak {formatDateTime(new Date())}</Text>
          <Text render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>,
  );
}
