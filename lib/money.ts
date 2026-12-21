/** Batas atas nominal agar muat di kolom INTEGER 32-bit. */
export const MAX_RUPIAH = 2_000_000_000;

export function formatNumber(value: number) {
  const digits = Math.abs(Math.round(value)).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return value < 0 ? `-${grouped}` : grouped;
}

/** 150000 -> "Rp 150.000" */
export function formatRupiah(value: number) {
  return value < 0 ? `-Rp ${formatNumber(-value)}` : `Rp ${formatNumber(value)}`;
}

/** "Rp 150.000" -> 150000. Karakter selain angka diabaikan. */
export function parseRupiah(text: string) {
  const digits = text.replace(/\D/g, "");
  return digits ? Math.min(Number(digits), MAX_RUPIAH) : 0;
}

/** Diskon ditulis sebagai angka persen: "10" atau "2,5". Hasil di luar 0-100 berarti tidak valid. */
export const parsePercent = (text: string) => Number(text.trim().replace(",", ".")) || 0;

export function percentOf(percent: number, base: number) {
  return Math.round((base * Math.min(Math.max(percent, 0), 100)) / 100);
}

/**
 * Bagi `total` secara proporsional terhadap `weights` tanpa selisih pembulatan
 * (metode sisa terbesar): jumlah hasil selalu sama persis dengan `total`.
 */
export function allocate(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) return weights.map(() => 0);
  const exact = weights.map((w) => BigInt(total) * BigInt(w));
  const result = exact.map((x) => Number(x / BigInt(sum)));
  let rest = total - result.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, remainder: Number(x % BigInt(sum)) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of order) {
    if (rest <= 0) break;
    result[i] += 1;
    rest -= 1;
  }
  return result;
}
