import type { PrismaClient } from "@/generated/prisma/client";
import { UserError } from "@/lib/errors";
import type { ProofInput } from "@/lib/schemas";
import { saleScope, type Actor } from "./access";

/** Staf boleh melengkapi bukti yang kosong; mengganti bukti yang sudah ada khusus admin. */
export async function saveProof(db: PrismaClient, actor: Actor, { paymentId, image }: ProofInput) {
  const payment = await db.payment.findFirst({
    where: { id: paymentId, sale: { AND: [{ isDeleted: false }, saleScope(actor)] } },
    select: { proof: { select: { paymentId: true } } },
  });
  if (!payment) throw new UserError("Pembayaran tidak ditemukan");
  if (payment.proof && actor.role !== "ADMIN") throw new UserError("Bukti sudah ada. Minta admin untuk menggantinya.");
  await db.paymentProof.upsert({
    where: { paymentId },
    create: { paymentId, image },
    update: { image, createdAt: new Date() },
  });
}

export async function getProof(db: PrismaClient, actor: Actor, paymentId: string) {
  const proof = await db.paymentProof.findFirst({
    where: { paymentId, payment: { sale: saleScope(actor) } },
    select: { image: true },
  });
  return proof?.image ?? null;
}
