import path from 'node:path'
import { defineConfig } from 'prisma/config'
import dotenv from 'dotenv'

// Load environment variables when using prisma.config.ts
dotenv.config()

// Prisma 7: the datasource URL moved out of schema.prisma. `prisma generate` does not connect,
// so a placeholder keeps install/build working when DATABASE_URL is not set.
export default defineConfig({
  schema: path.join('prisma'),
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5432/placeholder',
  },
})
