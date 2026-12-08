import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// neon link writes .env.local, or .env if that file exists
config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.DATABASE_URL) throw new Error("DATABASE URL is not set");

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    // url: process.env.DATABASE_URL_UNPOOLED!,
  },
});
