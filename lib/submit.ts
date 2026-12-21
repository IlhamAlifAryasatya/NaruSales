"use client";

import { toast } from "sonner";
import type { ActionResult } from "./actions/run";

/** Jalankan server action, tampilkan notifikasi, kembalikan data atau null bila gagal. */
export async function submit<T>(action: Promise<ActionResult<T>>, success?: string) {
  try {
    const result = await action;
    if (!result.ok) {
      toast.error(result.error);
      return null;
    }
    if (success) toast.success(success);
    return { data: result.data };
  } catch {
    toast.error("Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.");
    return null;
  }
}
