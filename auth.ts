import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "./lib/db";
import { z } from "zod";
import { randomUUID } from "node:crypto";
declare module "next-auth" {
  interface User {
    sid?: string;
  }
}
export const { auth, handlers, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt", maxAge: 3600 },
  pages: { signIn: "/connexion" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const input = z
          .object({
            email: z.literal("demo@example.test"),
            password: z.string().min(1).max(128),
          })
          .safeParse(raw);
        if (
          !input.success ||
          process.env.VERCEL ||
          !process.env.DEMO_PASSWORD ||
          !["http://127.0.0.1:4056", "http://127.0.0.1:4057"].includes(
            process.env.API_BASE_URL ?? "",
          )
        )
          return null;
        const res = await fetch(process.env.API_BASE_URL + "/login", {
          method: "POST",
          body: JSON.stringify(input.data),
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const data = z
          .object({ userId: z.literal(42), token: z.jwt() })
          .safeParse(await res.json());
        if (!data.success) return null;
        const user = await db.user.findFirst({
          where: { email: input.data.email, businessId: data.data.userId },
        });
        if (!user) return null;
        await db.session.deleteMany({
          where: { expires: { lte: new Date() } },
        });
        const row = await db.session.create({
          data: {
            sessionToken: randomUUID(),
            userId: user.id,
            apiToken: data.data.token,
            expires: new Date(Date.now() + 3600000),
          },
        });
        return { id: user.id, name: user.name, email: user.email, sid: row.id };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.sid = user.sid;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      session.user.sid = String(token.sid);
      return session;
    },
  },
  events: {
    async signOut(event) {
      if ("token" in event && typeof event.token?.sid === "string")
        await db.session.deleteMany({
          where: { id: event.token.sid, userId: event.token.sub },
        });
    },
  },
});
