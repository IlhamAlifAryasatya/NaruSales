"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { RANGE_PRESETS, today, type RangePreset } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Input } from "./ui/form";

type Props = { preset: RangePreset | "semua"; from: string; to: string; allowAll?: boolean };

/** Ubah parameter URL tanpa menghilangkan filter lain; selalu kembali ke halaman 1. */
export function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    next.delete("hal");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    start(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  }
  return { update, pending };
}

export function RangeFilter({ preset, from, to, allowAll }: Props) {
  const { update, pending } = useFilterParams();
  const options = { ...(allowAll ? { semua: "Semua" } : {}), ...RANGE_PRESETS };
  return (
    <div className={cn("flex max-w-full flex-wrap items-center gap-2", pending && "opacity-60")}>
      <div role="group" aria-label="Rentang tanggal" className="flex max-w-full overflow-x-auto rounded-md border bg-surface">
        {Object.entries(options).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={preset === value}
            onClick={() =>
              update(value === "kustom" ? { rentang: value, dari: from, sampai: to } : { rentang: value, dari: "", sampai: "" })
            }
            className={cn(
              "h-9 whitespace-nowrap border-r px-3 font-medium last:border-r-0",
              preset === value ? "bg-primary text-white" : "hover:bg-hover",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {preset === "kustom" && (
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="Dari tanggal" className="w-38" max={today()} value={from} onChange={(e) => e.target.value && update({ dari: e.target.value })} />
          <span className="text-muted">s/d</span>
          <Input type="date" aria-label="Sampai tanggal" className="w-38" max={today()} value={to} onChange={(e) => e.target.value && update({ sampai: e.target.value })} />
        </div>
      )}
    </div>
  );
}
