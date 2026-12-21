/** Semua batas hari memakai zona waktu toko: WIB (UTC+7, tanpa DST). */
const TIME_ZONE = "Asia/Jakarta";
const OFFSET = "+07:00";
const DAY_MS = 86_400_000;

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const displayDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const displayTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** Date -> "YYYY-MM-DD" menurut WIB. */
export const toDay = (date: Date) => dayFormat.format(date);
export const today = () => toDay(new Date());
export const startOfDay = (day: string) => new Date(`${day}T00:00:00.000${OFFSET}`);
export const addDays = (day: string, n: number) =>
  toDay(new Date(startOfDay(day).getTime() + n * DAY_MS));

export const formatDate = (date: Date) => displayDate.format(date);
export const formatDateTime = (date: Date) =>
  `${displayDate.format(date)} ${displayTime.format(date)}`;

export function isValidDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = startOfDay(day);
  return !Number.isNaN(date.getTime()) && toDay(date) === day;
}

/** Hari yang dipilih user, dengan jam saat ini agar urutan transaksi tetap wajar. */
export function dayWithCurrentTime(day: string) {
  const now = new Date();
  const sinceMidnight = now.getTime() - startOfDay(toDay(now)).getTime();
  return new Date(startOfDay(day).getTime() + sinceMidnight);
}

export const RANGE_PRESETS = {
  "hari-ini": "Hari Ini",
  "minggu-ini": "Minggu Ini",
  "bulan-ini": "Bulan Ini",
  kustom: "Kustom",
} as const;
export type RangePreset = keyof typeof RANGE_PRESETS;
export type DayRange = { from: string; to: string };

/** Minggu dimulai hari Senin. */
export function presetRange(preset: Exclude<RangePreset, "kustom">, now = today()): DayRange {
  if (preset === "hari-ini") return { from: now, to: now };
  if (preset === "bulan-ini") return { from: `${now.slice(0, 7)}-01`, to: now };
  const weekday = new Date(`${now}T00:00:00Z`).getUTCDay();
  return { from: addDays(now, -((weekday + 6) % 7)), to: now };
}

export function resolveRange(params: { rentang?: unknown; dari?: unknown; sampai?: unknown }) {
  const { rentang, dari, sampai } = params;
  if (rentang === "kustom" && isValidDay(dari) && isValidDay(sampai)) {
    const [from, to] = dari <= sampai ? [dari, sampai] : [sampai, dari];
    return { preset: "kustom" as RangePreset, from, to };
  }
  const preset = rentang === "hari-ini" || rentang === "minggu-ini" ? rentang : "bulan-ini";
  return { preset: preset as RangePreset, ...presetRange(preset) };
}

/** Filter Prisma untuk rentang hari inklusif. */
export const dateFilter = ({ from, to }: DayRange) => ({
  gte: startOfDay(from),
  lt: startOfDay(addDays(to, 1)),
});
