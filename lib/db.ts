import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur. Salin .env.example menjadi .env.");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    // Database online punya jeda jaringan, jadi beri waktu lebih untuk faktur dengan banyak item.
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  });
}

export const db = globalForDb.db ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
