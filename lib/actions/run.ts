import "server-only";
import { refresh } from "next/cache";
import type { z } from "zod";
import { UserError } from "@/lib/errors";
import { getCurrentUser, type CurrentUser } from "@/lib/session";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Setiap action: cek sesi, cek peran, validasi input, baru jalankan. */
export async function runAction<S extends z.ZodType, T>(
  options: { schema: S; input: unknown; adminOnly?: boolean },
  handler: (input: z.output<S>, user: CurrentUser) => Promise<T>,
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan login lagi." };
  if (options.adminOnly && user.role !== "ADMIN") return { ok: false, error: "Fitur ini khusus admin." };
  const parsed = options.schema.safeParse(options.input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    const data = await handler(parsed.data, user);
    refresh();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Terjadi kesalahan di server. Coba lagi." };
  }
}
