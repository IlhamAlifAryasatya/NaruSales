import type { ItemType, PaymentMethod, PaymentStatus, Role } from "@/generated/prisma/enums";

export const GENERAL_CUSTOMER = "Pelanggan Umum";

export const ITEM_LABEL: Record<ItemType, string> = { PRODUCT: "Produk", TREATMENT: "Treatment" };

export const STATUS_LABEL: Record<PaymentStatus, string> = {
  PAID: "Lunas",
  PARTIAL: "Sebagian",
  UNPAID: "Belum Lunas",
};
export const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: "Tunai",
  TRANSFER: "Transfer",
  QRIS: "QRIS",
  OTHER: "Lainnya",
};
export const ROLE_LABEL: Record<Role, string> = { ADMIN: "Admin / Owner", STAFF: "Staf / Kasir" };

export const ADJUST_REASONS = {
  RESTOCK: "Restock / barang masuk",
  OPNAME: "Hasil opname",
  RUSAK: "Rusak / kedaluwarsa",
  LAINNYA: "Lainnya",
} as const;
