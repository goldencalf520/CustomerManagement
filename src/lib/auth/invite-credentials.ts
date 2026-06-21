/**
 * 邀请码 / 鉴权平台（InvitationSupabase）凭据。
 *
 * 登录、注册、邀请码绑定全部由平台的「产品用户」体系托管。
 *
 * ⚠️ API Key / Secret 是「每个子项目」专属的，需要在 InvitationSupabase 后台
 * 「子项目 → 新建子项目」时获取（Secret 只显示一次）。把本项目的专属密钥填入
 * .env.local 的 INVITE_API_KEY / INVITE_API_SECRET，不要复用别的项目的。
 */
const DEFAULT_INVITE_GW_URL = "https://invitation-supabase.vercel.app";

function resolve(envVal: string | undefined, fallback: string): string {
  const v = envVal?.trim();
  return v && v.length > 0 ? v : fallback;
}

export const INVITE_GW_URL = resolve(process.env.INVITE_GW_URL, DEFAULT_INVITE_GW_URL);
export const INVITE_API_KEY = (process.env.INVITE_API_KEY ?? "").trim();
export const INVITE_API_SECRET = (process.env.INVITE_API_SECRET ?? "").trim();

/** 可选 Ed25519 响应公钥（仅环境变量，无默认）。配置后强制非对称验签。 */
export const INVITE_RESP_PUBKEY =
  process.env.INVITE_RESP_PUBLIC_KEY || process.env.INVITE_RESP_PUBKEY;
