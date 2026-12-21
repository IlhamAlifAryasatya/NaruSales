const MAX_SIDE = 1400;
const QUALITY = 0.75;

/** Kecilkan foto di browser lalu ubah ke JPEG, sehingga foto kamera beberapa MB menjadi ratusan KB. */
export async function compressImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff"; // PNG transparan jangan menjadi hitam
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("Gagal memproses gambar");
  return new Uint8Array(await blob.arrayBuffer());
}
