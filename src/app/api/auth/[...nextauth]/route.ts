import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  callbacks: {
    async signIn({ user, profile }) {
      if (!user?.email) return false;
      const emailVerified =
        (profile as { email_verified?: boolean } | undefined)?.email_verified === true;
      if (!emailVerified) return false;
      const googleSub =
        (profile as { sub?: string } | undefined)?.sub;
      if (!googleSub) return false;
      const database = getDb();
      if (!database) return true;

      try {
        let [existing] = await database
          .select({ id: users.id })
          .from(users)
          .where(eq(users.clerkId, `google_${googleSub}`))
          .limit(1);

        if (!existing) {
          [existing] = await database
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, user.email.toLowerCase()))
            .limit(1);
        }

        if (!existing) {
          const [created] = await database
            .insert(users)
            .values({
              clerkId: `google_${googleSub}`,
              displayName: user.name || (user.email ? user.email.split("@")[0] : ""),
              email: user.email.toLowerCase(),
              phone: null,
            })
            .returning({ id: users.id });
          existing = created;
        }

        try {
          user.id = existing.id;
        } catch {
          // user.id may be read-only in some environments; proceed anyway
        }
        return true;
      } catch {
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id as string | undefined;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as Record<string, unknown>).id = token.userId;
        (session.user as Record<string, unknown>).email = token.email;
        (session.user as Record<string, unknown>).name = token.name;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
