import { drizzle } from "drizzle-orm/vercel-postgres";
import { sql } from "@vercel/postgres";
import * as schema from "./schema";

/**
 * Drizzle 客户端，基于 Vercel Postgres（@vercel/postgres）。
 * 在 Vercel 上连接数据库后，POSTGRES_URL 等环境变量会被自动注入。
 */
export const db = drizzle(sql, { schema });

export { schema };
