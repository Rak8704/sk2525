/* eslint-disable @typescript-eslint/no-explicit-any */
import NextAuth from "next-auth";
import { db } from "./lib/db";

import authConfig from "./auth.config";

export const { signIn, signOut, auth, handlers } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  trustHost : true,
  callbacks: {
    async jwt({ token, user }) {
      console.log("JWT callback - token:", token, "user:", user);
      if (user) {
        token.sub = user.id;
      }
      console.log("JWT callback - updated token:", token);
      return token;
    },
    async session({ token, session }: { token : any; session : any}) {
      console.log("Session callback - token:", token, "session:", session);
      if (token.sub && session.user) {
        console.log("Fetching user from DB with ID:", token.sub);
        const user = await db.user.findUnique({
          where: { id: token.sub },
          include: { wallet: true },
        });

        console.log("Session callback - user from DB:", user);

        if (user?.password) {
          user.password = "";
        }

        if (user) {
          session.user = {
            ...user,
            id: user.id, // Ensure ID is explicitly set
            emailVerified: new Date(),
            email: ""
          };
          console.log("Session user updated with wallet:", session.user.wallet);
        }
      }
      console.log("Session callback - updated session:", session);
      return session;
    },
  },
});
