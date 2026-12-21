import { Document, Page, StyleSheet, Text, View, renderToBuffer, type Styles } from "@react-pdf/renderer";
import { formatDate, formatDateTime } from "@/lib/dates";
import { GENERAL_CUSTOMER, METHOD_LABEL, STATUS_LABEL } from "@/lib/labels";
import { formatNumber, formatRupiah } from "@/lib/money";
import type { SaleDetail } from "@/lib/services/sale-queries";
import { STORE } from "@/lib/store";

const bold = "Helvetica-Bold";
const a4 = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10, color: "#16213a" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#dfe4ed", paddingVertical: 6 },
  header: { backgroundColor: "#1d5fd1", color: "#ffffff", fontFamily: bold },
  muted: { color: "#5b6780" },
  totals: { width: 230, marginLeft: "auto", marginTop: 12, gap: 5 },
});
const COLUMNS = [
  { label: "Produk", flex: 3, align: "left" },
  { label: "Qty", flex: 0.7, align: "right" },
  { label: "Harga", flex: 1.4, align: "right" },
  { label: "Diskon", flex: 1.3, align: "right" },
  { label: "Subtotal", flex: 1.5, align: "right" },
] as const;

function A4Row({ cells, style }: { cells: string[]; style?: Styles[string] }) {
  return (
    <View style={style ? [a4.row, style] : a4.row} wrap={false}>
      {cells.map((text, i) => (
        <Text key={i} style={{ flexGrow: COLUMNS[i].flex, flexBasis: 0, textAlign: COLUMNS[i].align, paddingHorizontal: 5 }}>{text}</Text>
      ))}
    </View>
  );
}

function Pair({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[a4.between, strong ? { fontFamily: bold } : {}]}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

function Totals({ sale }: { sale: SaleDetail }) {
  const methods = [...new Set(sale.payments.map((p) => METHOD_LABEL[p.method]))].join(", ");
  return (
    <>
      <Pair label="Subtotal" value={formatRupiah(sale.subtotal)} />
      {sale.discount > 0 && <Pair label="Diskon" value={`-${formatRupiah(sale.discount)}`} />}
      <Pair label="TOTAL" value={formatRupiah(sale.totalAmount)} strong />
      <Pair label={methods ? `Dibayar (${methods})` : "Dibayar"} value={formatRupiah(sale.paidAmount)} />
      {sale.totalAmount > sale.paidAmount && (
        <Pair label="Sisa Tagihan" value={formatRupiah(sale.totalAmount - sale.paidAmount)} strong />
      )}
    </>
  );
}

function InvoiceA4({ sale }: { sale: SaleDetail }) {
  return (
    <Page size="A4" style={a4.page}>
      <View style={[a4.between, { marginBottom: 24 }]}>
        <View style={{ gap: 3, maxWidth: 280 }}>
          <Text style={{ fontSize: 18, fontFamily: bold }}>{STORE.name}</Text>
          {STORE.address ? <Text style={a4.muted}>{STORE.address}</Text> : null}
          {STORE.phone ? <Text style={a4.muted}>{STORE.phone}</Text> : null}
        </View>
        <View style={{ gap: 3, alignItems: "flex-end" }}>
          <Text style={{ fontSize: 18, fontFamily: bold }}>FAKTUR</Text>
          <Text>{sale.invoiceNumber}</Text>
          <Text>{sale.isDeleted ? "DIBATALKAN" : STATUS_LABEL[sale.paymentStatus]}</Text>
        </View>
      </View>
      <View style={[a4.between, { marginBottom: 18 }]}>
        <View style={{ gap: 3, maxWidth: 280 }}>
          <Text style={a4.muted}>Kepada</Text>
          <Text style={{ fontFamily: bold }}>{sale.customer?.name ?? GENERAL_CUSTOMER}</Text>
          {sale.customer?.address ? <Text>{sale.customer.address}</Text> : null}
          {sale.customer?.phone ? <Text>{sale.customer.phone}</Text> : null}
        </View>
        <View style={{ gap: 3, alignItems: "flex-end" }}>
          <Text>Tanggal: {formatDate(sale.date)}</Text>
          {sale.dueDate ? <Text>Jatuh tempo: {formatDate(sale.dueDate)}</Text> : null}
          <Text>Kasir: {sale.user.name}</Text>
        </View>
      </View>
      <A4Row style={a4.header} cells={COLUMNS.map((c) => c.label)} />
      {sale.items.map((i) => (
        <A4Row
          key={i.id}
          cells={[i.product.name, formatNumber(i.qty), formatRupiah(i.unitPrice), i.discount ? formatRupiah(i.discount) : "-", formatRupiah(i.subtotal)]}
        />
      ))}
      <View style={a4.totals} wrap={false}><Totals sale={sale} /></View>
      {sale.notes ? <Text style={{ marginTop: 24 }}>Catatan: {sale.notes}</Text> : null}
    </Page>
  );
}

/** Kertas thermal 80 mm; tinggi halaman mengikuti isi agar kertas tidak terbuang. */
function Receipt({ sale }: { sale: SaleDetail }) {
  const lines = (text: string, perLine = 34) => Math.ceil(text.length / perLine);
  const height =
    185 +
    (STORE.phone ? 13 : 0) +
    (sale.dueDate ? 13 : 0) +
    (sale.discount ? 14 : 0) +
    (sale.isDeleted ? 13 : 0) +
    lines(STORE.address) * 11 +
    lines(sale.notes ?? "") * 11 +
    sale.items.reduce((sum, i) => sum + 20 + lines(i.product.name) * 11 + (i.discount ? 12 : 0), 0);
  const rule = <View style={{ borderBottomWidth: 0.7, borderStyle: "dashed", marginVertical: 5 }} />;
  return (
    <Page size={[227, height]} style={{ padding: 12, fontFamily: "Helvetica", fontSize: 9 }}>
      <View style={{ alignItems: "center", gap: 2 }}>
        <Text style={{ fontSize: 13, fontFamily: bold }}>{STORE.name}</Text>
        {STORE.address ? <Text style={{ textAlign: "center" }}>{STORE.address}</Text> : null}
        {STORE.phone ? <Text>{STORE.phone}</Text> : null}
      </View>
      {rule}
      <View style={{ gap: 2 }}>
        <Pair label={sale.invoiceNumber} value={formatDateTime(sale.date)} />
        <Pair label={sale.customer?.name ?? GENERAL_CUSTOMER} value={`Kasir: ${sale.user.name}`} />
        {sale.dueDate ? <Pair label="Jatuh tempo" value={formatDate(sale.dueDate)} /> : null}
      </View>
      {rule}
      {sale.items.map((i) => (
        <View key={i.id} style={{ marginBottom: 4 }}>
          <Text>{i.product.name}</Text>
          <Pair label={`${formatNumber(i.qty)} x ${formatRupiah(i.unitPrice)}`} value={formatRupiah(i.qty * i.unitPrice)} />
          {i.discount > 0 && <Pair label="Diskon" value={`-${formatRupiah(i.discount)}`} />}
        </View>
      ))}
      {rule}
      <View style={{ gap: 3 }}>
        <Totals sale={sale} />
      </View>
      {rule}
      {sale.isDeleted ? <Text style={{ textAlign: "center", fontFamily: bold }}>DIBATALKAN</Text> : null}
      {sale.notes ? <Text>{sale.notes}</Text> : null}
      <Text style={{ textAlign: "center", marginTop: 4 }}>Terima kasih</Text>
    </Page>
  );
}

export function invoiceToPdf(sale: SaleDetail, format: "a4" | "struk") {
  return renderToBuffer(
    <Document title={sale.invoiceNumber} creator={STORE.name}>
      {format === "struk" ? <Receipt sale={sale} /> : <InvoiceA4 sale={sale} />}
    </Document>,
  );
}
