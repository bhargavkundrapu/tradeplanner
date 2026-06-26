import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  // During build, database URL might be empty, so we fail gracefully or default
  console.warn("Warning: DATABASE_URL not set in environment.");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL || "",
  },
});
