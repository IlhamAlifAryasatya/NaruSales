import { describe, expect, it } from "vitest";
import { addDays, dateFilter, isValidDay, presetRange, resolveRange, toDay } from "@/lib/dates";
import { allocate, formatRupiah, parsePercent, parseRupiah, percentOf } from "@/lib/money";

describe("uang", () => {
  it("memformat dan membaca Rupiah", () => {
    expect(formatRupiah(150000)).toBe("Rp 150.000");
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(-1250000)).toBe("-Rp 1.250.000");
    expect(parseRupiah("Rp 150.000")).toBe(150000);
    expect(parseRupiah("")).toBe(0);
  });
  it("membaca diskon sebagai persen tanpa perlu mengetik %", () => {
    expect(percentOf(parsePercent("10"), 85_000)).toBe(8_500);
    expect(percentOf(parsePercent("2,5"), 100_000)).toBe(2_500);
    expect(percentOf(parsePercent(""), 100_000)).toBe(0);
    expect(percentOf(parsePercent("200"), 1_000)).toBe(1_000);
  });
  it("membagi nominal tanpa selisih pembulatan", () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(0, [0, 0])).toEqual([0, 0]);
    const parts = allocate(1_999_999_999, [1_333_333_333, 666_666_667, 1]);
    expect(parts.reduce((a, b) => a + b)).toBe(1_999_999_999);
  });
});

describe("tanggal WIB", () => {
  it("memakai batas hari WIB, bukan UTC", () => {
    expect(toDay(new Date("2026-01-31T17:00:00Z"))).toBe("2026-02-01");
    expect(toDay(new Date("2026-01-31T16:59:59Z"))).toBe("2026-01-31");
    const range = dateFilter({ from: "2026-02-01", to: "2026-02-28" });
    expect(range.gte.toISOString()).toBe("2026-01-31T17:00:00.000Z");
    expect(range.lt.toISOString()).toBe("2026-02-28T17:00:00.000Z");
  });
  it("menghitung minggu mulai Senin", () => {
    expect(presetRange("minggu-ini", "2026-12-21")).toEqual({ from: "2026-12-21", to: "2026-12-21" });
    expect(presetRange("minggu-ini", "2026-12-20")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
  });
  it("menolak tanggal palsu dan membetulkan rentang terbalik", () => {
    expect(isValidDay("2026-02-30")).toBe(false);
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(resolveRange({ rentang: "kustom", dari: "2026-03-05", sampai: "2026-03-01" })).toMatchObject({
      preset: "kustom",
      from: "2026-03-01",
      to: "2026-03-05",
    });
    expect(resolveRange({ rentang: "kustom", dari: "x", sampai: "y" }).preset).toBe("bulan-ini");
  });
});
