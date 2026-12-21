/** Membuat akun admin pertama tanpa data contoh: npm run db:admin -- email password "Nama" */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client";
import { userSchema } from "../lib/schemas";

const [email, password, name = "Owner"] = process.argv.slice(2);
const parsed = userSchema.safeParse({ email, password, name, role: "ADMIN", isActive: true });
if (!parsed.success) {
  console.error(`${parsed.error.issues[0].message}\nCara pakai: npm run db:admin -- email password "Nama"`);
  process.exit(1);
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const data = { name: parsed.data.name, role: "ADMIN" as const, isActive: true, password: await bcrypt.hash(password, 10) };
await db.user.upsert({ where: { email: parsed.data.email }, create: { ...data, email: parsed.data.email }, update: data });
await db.$disconnect();
console.log(`Admin ${parsed.data.email} siap dipakai.`);
