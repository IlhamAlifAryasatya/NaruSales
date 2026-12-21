import { PackageCheck, Plus, ShoppingBag, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TopProducts } from "@/components/top-products";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { formatDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatNumber, formatRupiah } from "@/lib/money";
import { getDashboard } from "@/lib/services/reports";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboard(db, user);
  const { receivable } = data;
  const stats = [
    { label: "Omzet hari ini", value: formatRupiah(data.today.revenue), note: `${formatNumber(data.today.count)} transaksi` },
    { label: "Omzet bulan ini", value: formatRupiah(data.month.revenue), note: "Setelah diskon" },
    { label: "Transaksi bulan ini", value: formatNumber(data.month.count), note: `${formatNumber(data.today.count)} hari ini` },
    {
      label: "Piutang belum lunas",
      value: formatRupiah(receivable.total),
      note: `${formatNumber(receivable.count)} faktur${receivable.overdue ? `, ${formatNumber(receivable.overdue)} lewat tempo` : ""}`,
      href: "/piutang",
    },
  ];
  return (
    <>
      <PageHeader title="Dashboard" description={`${formatDate(new Date())}${user.role === "STAFF" ? ", penjualan Anda" : ""}`}>
        <Link href="/penjualan/baru" className={buttonVariants()}><Plus /> Penjualan Baru</Link>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-muted">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold">{stat.value}</p>
            <p className="mt-1 text-muted">
              {stat.href ? <Link href={stat.href} className="font-medium text-primary hover:underline">{stat.note}</Link> : stat.note}
            </p>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid items-start gap-4 grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Card>
            <h2 className="border-b px-4 py-3 font-semibold">5 Produk Terlaris Bulan Ini</h2>
            {data.topProducts.length ? <TopProducts products={data.topProducts} /> : <EmptyState icon={ShoppingBag} title="Belum ada produk terjual bulan ini" />}
          </Card>
          <Card>
            <h2 className="border-b px-4 py-3 font-semibold">5 Treatment Terlaris Bulan Ini</h2>
            {data.topTreatments.length ? <TopProducts products={data.topTreatments} /> : <EmptyState icon={Sparkles} title="Belum ada treatment terjual bulan ini" />}
          </Card>
        </div>
        <Card>
          <h2 className="border-b px-4 py-3 font-semibold">Stok Menipis</h2>
          {data.lowStock.length ? (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {data.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted">{p.sku}, minimum {formatNumber(p.minStock)}</p></div>
                  <Badge tone={p.stock === 0 ? "danger" : "warning"}>{p.stock === 0 ? "Habis" : `Sisa ${formatNumber(p.stock)}`}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={PackageCheck} title="Semua stok aman" />
          )}
        </Card>
      </div>
    </>
  );
}
