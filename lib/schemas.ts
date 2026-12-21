import { z } from "zod";
import { isValidDay } from "./dates";
import { MAX_RUPIAH } from "./money";

const MAX_QTY = 1_000_000;

const text = (label: string, max = 150) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(max, `${label} maksimal ${max} karakter`);
const optionalText = (max = 500) =>
  z.string().trim().max(max, `Maksimal ${max} karakter`).transform((v) => v || null);
const money = z
  .number({ error: "Nominal tidak valid" })
  .int("Nominal harus bilangan bulat")
  .min(0, "Nominal tidak boleh negatif")
  .max(MAX_RUPIAH, "Nominal terlalu besar");
const count = z
  .number({ error: "Jumlah tidak valid" })
  .int("Harus bilangan bulat")
  .min(0, "Tidak boleh negatif")
  .max(MAX_QTY, "Terlalu besar");
const positiveQty = count.min(1, "Minimal 1");
const day = z.custom<string>(isValidDay, "Tanggal tidak valid");
const id = z.string().min(1).max(50);
const email = z.string().trim().toLowerCase().pipe(z.email("Email tidak valid"));
// bcrypt hanya membaca 72 byte pertama
const password = z.string().min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter");
const MAX_PROOF_BYTES = 2_000_000;
/** Browser selalu mengirim JPEG hasil kompresi, jadi format lain ditolak. */
const proof = z
  .custom<Uint8Array<ArrayBuffer>>(
    (v) => v instanceof Uint8Array && v[0] === 0xff && v[1] === 0xd8 && v[2] === 0xff,
    "Foto bukti tidak valid",
  )
  .refine((v) => v.length <= MAX_PROOF_BYTES, "Ukuran foto bukti terlalu besar");
const method = z.enum(["CASH", "TRANSFER", "QRIS", "OTHER"]);

export const loginSchema = z.object({ email, password: z.string().min(1, "Password wajib diisi") });

export const productSchema = z.object({
  id: id.optional(),
  type: z.enum(["PRODUCT", "TREATMENT"]),
  sku: text("Kode", 50).transform((v) => v.toUpperCase()),
  name: text("Nama"),
  category: optionalText(80),
  costPrice: money,
  sellPrice: money,
  minStock: count,
  /** Hanya dipakai saat produk dibuat; setelahnya stok diubah lewat penyesuaian. */
  initialStock: count,
});

export const customerSchema = z.object({
  id: id.optional(),
  name: text("Nama pelanggan"),
  phone: optionalText(30),
  address: optionalText(),
  notes: optionalText(),
});

export const stockSchema = z.object({
  productId: id.min(1, "Pilih produk"),
  type: z.enum(["IN", "OUT"]),
  qty: positiveQty,
  reason: z.enum(["RESTOCK", "OPNAME", "RUSAK", "LAINNYA"]),
  note: optionalText(200),
});

export const saleSchema = z.object({
  customerId: id.nullable(),
  date: day,
  dueDate: day.nullable(),
  discount: money,
  notes: optionalText(),
  items: z
    .array(z.object({ productId: id, qty: positiveQty, discount: money }))
    .min(1, "Tambahkan minimal satu produk atau treatment")
    .max(200, "Maksimal 200 baris per faktur"),
  payment: z.object({ amount: money, method, proof: proof.nullish() }),
  /** Total yang dilihat kasir; ditolak bila harga produk berubah di tengah jalan. */
  expectedTotal: money,
});

export const paymentSchema = z.object({
  saleId: id,
  date: day,
  amount: money.min(1, "Nominal harus lebih dari 0"),
  method,
  notes: optionalText(200),
  proof: proof.nullish(),
});

export const proofSchema = z.object({ paymentId: id, image: proof });

export const userSchema = z
  .object({
    id: id.optional(),
    name: text("Nama"),
    email,
    role: z.enum(["ADMIN", "STAFF"]),
    isActive: z.boolean(),
    password: z.union([z.literal(""), password]),
  })
  .refine((v) => v.id || v.password, { path: ["password"], error: "Password wajib diisi" });

export const idSchema = z.object({ id });

export type ProductInput = z.output<typeof productSchema>;
export type CustomerInput = z.output<typeof customerSchema>;
export type StockInput = z.output<typeof stockSchema>;
export type SaleInput = z.output<typeof saleSchema>;
export type PaymentInput = z.output<typeof paymentSchema>;
export type ProofInput = z.output<typeof proofSchema>;
export type UserInput = z.output<typeof userSchema>;
