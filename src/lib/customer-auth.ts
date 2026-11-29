import "server-only";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

/**
 * Auth.js v5 สำหรับ "ลูกค้า" (หน้าบ้าน) — แยกจากระบบทีมงาน (/admin) โดยสิ้นเชิง:
 *   - ตาราง Customer (ไม่ใช่ User), route /api/auth/*, cookie "customer.*", secret AUTH_SECRET
 *   - ระบบ admin ใช้ cookie "admin_session" + SESSION_SECRET + src/lib/auth.ts
 * session เป็น JWT (ไม่มี adapter) เพราะ Credentials provider รองรับเฉพาะ JWT
 */

const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 วัน
const secureCookies = process.env.NODE_ENV === "production";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: secureCookies };

export const BCRYPT_ROUNDS = 12;

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

class InvalidLogin extends CredentialsSignin {
  override code = "invalid_credentials";
}

// hash จำลอง (สร้างครั้งเดียว) — ตรวจเสมอแม้ไม่พบอีเมล เพื่อให้เวลาตอบสนองใกล้เคียงกัน (กันเดาว่าอีเมลไหนมีบัญชี)
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHash ??= bcrypt.hash(crypto.randomUUID(), BCRYPT_ROUNDS);
  return dummyHash;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
  cookies: {
    sessionToken: { name: "customer.session-token", options: cookieOptions },
    callbackUrl: { name: "customer.callback-url", options: cookieOptions },
    csrfToken: { name: "customer.csrf-token", options: cookieOptions },
    pkceCodeVerifier: { name: "customer.pkce.code_verifier", options: { ...cookieOptions, maxAge: 900 } },
    state: { name: "customer.state", options: { ...cookieOptions, maxAge: 900 } },
    nonce: { name: "customer.nonce", options: cookieOptions },
  },
  pages: { signIn: "/shopping/login", error: "/shopping/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = typeof raw?.email === "string" ? raw.email.trim().toLowerCase() : "";
        const password = typeof raw?.password === "string" ? raw.password : "";
        if (!email || !password || password.length > 200) throw new InvalidLogin();

        const customer = await prisma.customer.findUnique({
          where: { email },
          select: { id: true, email: true, name: true, avatarUrl: true, passwordHash: true },
        });
        const valid = await bcrypt.compare(password, customer?.passwordHash ?? (await getDummyHash()));
        if (!customer?.passwordHash || !valid) throw new InvalidLogin();

        return { id: String(customer.id), email: customer.email, name: customer.name, image: customer.avatarUrl };
      },
    }),
    ...(isGoogleConfigured()
      ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET })]
      : []),
  ],
  callbacks: {
    /**
     * Google: ผูกบัญชีด้วย googleId → ถ้ายังไม่มี ผูกกับอีเมลเดิม (เฉพาะอีเมลที่ Google ยืนยันแล้ว) → ไม่มีเลยสร้างใหม่
     */
    async signIn({ account, profile, user }) {
      if (account?.provider !== "google") return true;
      const email = profile?.email?.toLowerCase();
      const googleId = account.providerAccountId;
      if (!email || profile?.email_verified !== true || !googleId) return "/shopping/login?error=google_unverified";

      const existing =
        (await prisma.customer.findUnique({ where: { googleId }, select: { id: true } })) ??
        (await prisma.customer.findUnique({ where: { email }, select: { id: true } }));

      const customer = existing
        ? await prisma.customer.update({
            where: { id: existing.id },
            data: { googleId, avatarUrl: typeof profile.picture === "string" ? profile.picture : undefined },
            select: { id: true },
          })
        : await prisma.customer.create({
            data: {
              email,
              googleId,
              name: (profile.name ?? email.split("@")[0] ?? "สมาชิก").slice(0, 120),
              avatarUrl: typeof profile.picture === "string" ? profile.picture : null,
            },
            select: { id: true },
          });
      user.id = String(customer.id);
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) token.customerId = Number(user.id);
      return token;
    },
    async session({ session, token }) {
      if (token.customerId) session.user.id = String(token.customerId);
      return session;
    },
  },
});

export interface CurrentCustomer {
  id: number;
  email: string;
  name: string;
  avatarUrl: string | null;
}

/** ลูกค้าที่ login อยู่ (ตรวจกับ DB — บัญชีที่ถูกลบจะได้ null) — cache() ต่อ request */
export const getCurrentCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const session = await auth();
  const id = Number(session?.user?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return prisma.customer.findUnique({ where: { id }, select: { id: true, email: true, name: true, avatarUrl: true } });
});
