import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/schemas";

// Dipakai saat email tidak ditemukan agar waktu respons tidak membocorkan email terdaftar.
const DUMMY_HASH = bcrypt.hashSync("tidak-dipakai", 10);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        const valid = await bcrypt.compare(parsed.data.password, user?.password ?? DUMMY_HASH);
        if (!user || !valid || !user.isActive) return null;
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
});
