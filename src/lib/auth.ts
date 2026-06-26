import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET environment variable is missing.");
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowedEmail = process.env.ALLOWED_EMAIL;
          if (!allowedEmail) {
            throw new Error("Authentication is misconfigured. ALLOWED_EMAIL is not set.");
          }
          if (!user.email || user.email.toLowerCase() !== allowedEmail.toLowerCase()) {
            throw new Error("Registration is restricted to the owner of this workspace.");
          }
          return { data: user };
        },
      },
    },
  },
});
export type Session = typeof auth.$Infer.Session;
