import { createHash } from "node:crypto";
import { getAuthUserSalt } from "./config";

/**
 * 发往邀请码平台前先哈希用户 id，避免平台沉淀明文 PII。
 * 注意：使用平台代管的「产品用户」体系时，externalUser 用的就是平台返回的
 * user.id，本函数主要用于 verify/redeem 里需要传 externalUser 的自管用户场景。
 */
export function hashExternalUser(userId: string): string {
  return createHash("sha256").update(userId + getAuthUserSalt()).digest("hex");
}
