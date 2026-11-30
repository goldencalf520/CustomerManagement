import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Neon Postgres 连接串。
 * 优先使用 DATABASE_URL（Vercel 上 Neon 集成默认注入）；
 * 兼容旧项目的 POSTGRES_URL（Vercel Postgres 时代的变量名）。
 */
const connectionString =
  process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? "";

/**
 * Neon HTTP 查询客户端。适合 Serverless / Edge 环境：
 * 每次查询通过 HTTP 发送，无需在函数实例里维护 TCP 连接池。
 */
export const sql = neon(connectionString);

/**
 * Drizzle 客户端，基于 Neon HTTP 驱动。
 * 在 Vercel 上连接 Neon 数据库后，DATABASE_URL 等环境变量会自动注入。
 */
export const db = drizzle(sql, { schema });

export { schema };
