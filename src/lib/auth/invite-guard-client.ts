import { InviteGuard } from "./invite-guard";
import {
  INVITE_GW_URL,
  INVITE_API_KEY,
  INVITE_API_SECRET,
  INVITE_RESP_PUBKEY,
} from "./invite-credentials";

// 进程内单例，复用宽限缓存与端点粘滞状态。
let guard: InviteGuard | null = null;

export const INVITE_GUARD_TIMEOUT_MS = Number(process.env.INVITE_GUARD_TIMEOUT_MS ?? 45000);

export function getInviteGuard(): InviteGuard {
  if (!guard) {
    if (!INVITE_GW_URL || !INVITE_API_KEY || !INVITE_API_SECRET) {
      throw new Error(
        "缺少邀请码平台配置（INVITE_GW_URL / INVITE_API_KEY / INVITE_API_SECRET）"
      );
    }
    guard = new InviteGuard({
      baseUrl: INVITE_GW_URL,
      apiKey: INVITE_API_KEY,
      apiSecret: INVITE_API_SECRET,
      failStrategy: "closed", // 安全优先：平台不可达时拒绝。需要可用性优先改 "grace"
      respPublicKey: INVITE_RESP_PUBKEY,
      timeoutMs: INVITE_GUARD_TIMEOUT_MS,
    });
  }
  return guard;
}
