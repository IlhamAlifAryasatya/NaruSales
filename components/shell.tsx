"use client";

import {
  Boxes, ChartColumn, HandCoins, LayoutDashboard, LogOut, Menu, Package, Plus, ReceiptText, Sparkles, UserCog, Users, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { Role } from "@/generated/prisma/enums";
import { logout } from "@/lib/actions/auth";
import { ROLE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./ui/button";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/penjualan", label: "Penjualan", icon: ReceiptText },
  { href: "/piutang", label: "Piutang", icon: HandCoins },
  { href: "/produk", label: "Produk", icon: Package },
  { href: "/treatment", label: "Treatment", icon: Sparkles },
  { href: "/pelanggan", label: "Pelanggan", icon: Users },
  { href: "/stok", label: "Mutasi Stok", icon: Boxes, admin: true },
  { href: "/laporan", label: "Laporan", icon: ChartColumn, admin: true },
  { href: "/pengguna", label: "Pengguna", icon: UserCog, admin: true },
];

type Props = { storeName: string; user: { name: string; role: Role }; children: ReactNode };

export function Shell({ storeName, user, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((item) => !item.admin || user.role === "ADMIN");
  return (
    <div className="lg:pl-56">
      {open && (
        <button aria-label="Tutup menu" className="fixed inset-0 z-30 bg-nav/45 lg:hidden" onClick={() => setOpen(false)} />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-56 flex-col bg-nav text-white lg:visible lg:translate-x-0",
          open ? "visible translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">NaruSales</p>
            <p className="truncate text-xs text-white/70">{storeName}</p>
          </div>
          <button className="lg:hidden" aria-label="Tutup menu" onClick={() => setOpen(false)}>
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 font-medium text-white/80 hover:bg-nav-active hover:text-white",
                  active && "bg-nav-active text-white",
                )}
              >
                <Icon className="size-4.5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-white/15 p-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-xs text-white/70">{ROLE_LABEL[user.role]}</p>
          </div>
          <form action={logout}>
            <button type="submit" aria-label="Keluar" title="Keluar" className="rounded-md p-2 hover:bg-nav-active">
              <LogOut className="size-4.5" />
            </button>
          </form>
        </div>
      </aside>
      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-surface px-4 lg:hidden">
        <Button variant="ghost" size="icon" aria-label="Buka menu" onClick={() => setOpen(true)}>
          <Menu />
        </Button>
        <span className="font-bold">NaruSales</span>
        <Link href="/penjualan/baru" aria-label="Penjualan baru" className={buttonVariants({ size: "icon" })}>
          <Plus />
        </Link>
      </div>
      <main className="mx-auto max-w-7xl p-4 lg:p-6">{children}</main>
    </div>
  );
}
