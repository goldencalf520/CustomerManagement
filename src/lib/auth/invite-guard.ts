// invite-guard — 子项目接入 SDK（Node 18+ / Next.js runtime = "nodejs"）。
// 封装：HMAC 请求签名、响应验签（HMAC + 可选 Ed25519）、多端点自动回退、
// 宽限缓存与 fail 策略。所有与邀请码平台（InvitationSupabase）的通信都应
// 经过这里，因此中间层无法伪造 valid:true 的响应。
import {
  createHash,
  createHmac,
  createPublicKey,
  randomUUID,
  timingSafeEqual,
  verify as nodeVerify,
} from "node:crypto";

export interface InviteGuardOptions {
  /** 网关地址。单端点用这个。 */
  baseUrl?: string;
  /**
   * 多个网关地址（主备），按优先级排序。连接层失败（网络/DNS/超时/abort）时
   * 自动回退到下一个；拿到 HTTP 响应即视为该端点可达并记忆为首选。
   */
  baseUrls?: string[];
  apiKey: string;
  apiSecret: string;
  /** 平台不可达时策略：closed = 拒绝（默认，安全优先）；grace = 命中未过期缓存则放行。 */
  failStrategy?: "closed" | "grace";
  /** 宽限缓存 TTL（秒）。配合 failStrategy=grace 使用。 */
  graceTtlSec?: number;
  /** 平台 Ed25519 公钥（base64 DER）。配置后强制校验非对称响应签名。 */
  respPublicKey?: string;
  /** 请求超时（毫秒），默认 5000。 */
  timeoutMs?: number;
}

export interface VerifyInput {
  code: string;
  externalUser?: string;
}

export interface VerifyResult {
  valid: boolean;
  reason?: string | null;
  message?: string;
  code?: {
    status: string;
    validFrom: string | null;
    validUntil: string | null;
    remainingSeats: number | null;
  };
  /** 本次结果是否来自宽限缓存（平台不可达时的降级）。 */
  fromCache?: boolean;
}

export interface RedeemResult {
  valid: boolean;
  reason?: string;
  bound?: boolean;
  alreadyBound?: boolean;
  remainingSeats?: number | null;
}

export interface ProductUserDto {
  id: string;
  email: string;
  displayName: string | null;
  status: "active" | "disabled";
  codeId: string | null;
  code: string | null;
  metadata: Record<string, unknown>;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UserAuthResult {
  valid?: boolean;
  reason?: string;
  message?: string;
  user?: ProductUserDto;
  token?: string;
  /**
   * 平台在「密码正确但绑定邀请码已过期/失效」时置位：会话仍签发，但用户
   * 必须先换绑一个有效邀请码才能进入应用。
   */
  needsInvite?: boolean;
  error?: { code: string; message: string };
}

interface CacheEntry {
  result: VerifyResult;
  expireAt: number;
  validUntil: number | null;
}

function sha256Hex(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
}

export class InviteGuard {
  private cache = new Map<string, CacheEntry>();
  private readonly baseUrls: string[];
  /** 上次成功拿到响应的端点下标，作为下次请求的起点（粘滞）。 */
  private preferred = 0;

  constructor(private opts: InviteGuardOptions) {
    const urls = [...(opts.baseUrls ?? []), ...(opts.baseUrl ? [opts.baseUrl] : [])]
      .map((u) => (typeof u === "string" ? u.trim().replace(/\/+$/, "") : ""))
      .filter((u) => u.length > 0);
    // Array.from 而非 [...set]：后者要求 tsconfig target≥ES2015 或 downlevelIteration，
    // 用 Array.from 可在任意目标项目 tsconfig 下编译。
    this.baseUrls = Array.from(new Set(urls));
    if (this.baseUrls.length === 0 || !opts.apiKey || !opts.apiSecret) {
      throw new Error("InviteGuard: baseUrl(s) / apiKey / apiSecret 必填");
    }
  }

  /** 登录核对（只读、高频）。平台不可达时按 failStrategy 决策。 */
  async verify(input: VerifyInput): Promise<VerifyResult> {
    const cacheKey = `${input.code}:${input.externalUser ?? ""}`;
    try {
      const result = await this.call<VerifyResult>("POST", "/v1/verify", input);
      if (result.valid && (this.opts.graceTtlSec ?? 0) > 0) {
        const validUntil = result.code?.validUntil
          ? new Date(result.code.validUntil).getTime()
          : null;
        this.cache.set(cacheKey, {
          result,
          expireAt: Date.now() + this.opts.graceTtlSec! * 1000,
          validUntil,
        });
      }
      return result;
    } catch (err) {
      return this.handleUnavailable(cacheKey, err);
    }
  }

  /** 首次绑定/核销（一次性，消耗名额）。 */
  async redeem(input: Required<VerifyInput>): Promise<RedeemResult> {
    return this.call<RedeemResult>("POST", "/v1/redeem", input);
  }

  // ── 产品用户（平台代管子产品的终端用户）──
  /** 注册产品用户；返回用户信息与会话 token。 */
  async registerUser(input: {
    email: string;
    password: string;
    displayName?: string;
    code?: string;
    metadata?: Record<string, unknown>;
  }): Promise<UserAuthResult> {
    return this.call<UserAuthResult>("POST", "/v1/users/register", input);
  }

  /** 产品用户登录。失败时返回 { valid: false, reason }。 */
  async loginUser(email: string, password: string): Promise<UserAuthResult> {
    return this.call<UserAuthResult>("POST", "/v1/users/login", { email, password });
  }

  /** 凭用户 token 查询当前用户。 */
  async getCurrentUser(token: string): Promise<{ user: ProductUserDto }> {
    return this.call<{ user: ProductUserDto }>("GET", "/v1/users/me", undefined, {
      Authorization: `Bearer ${token}`,
    });
  }

  /** 修改当前用户密码。 */
  async changePassword(
    token: string,
    oldPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean }> {
    return this.call<{ ok: boolean }>(
      "POST",
      "/v1/users/password",
      { oldPassword, newPassword },
      { Authorization: `Bearer ${token}` }
    );
  }

  /** 给当前用户绑定/换绑邀请码。 */
  async bindUserCode(
    token: string,
    code: string
  ): Promise<{ ok: boolean; codeId?: string; error?: { code: string; message: string } }> {
    return this.call(
      "POST",
      "/v1/users/bind-code",
      { code },
      { Authorization: `Bearer ${token}` }
    );
  }

  // ── 管理接口（需要密钥具备 manage scope）──
  async listUsers(
    opts: { search?: string; status?: "active" | "disabled"; limit?: number; offset?: number } = {}
  ): Promise<{ items: ProductUserDto[]; total: number; limit: number; offset: number }> {
    const qs = new URLSearchParams();
    Object.entries(opts).forEach(([k, v]) => {
      if (v != null) qs.set(k, String(v));
    });
    return this.call("GET", `/v1/users${qs.toString() ? `?${qs}` : ""}`, undefined);
  }

  async updateUser(
    userId: string,
    patch: {
      displayName?: string | null;
      status?: "active" | "disabled";
      password?: string;
      metadata?: Record<string, unknown>;
    }
  ): Promise<ProductUserDto> {
    return this.call("PATCH", `/v1/users/${userId}`, patch);
  }

  async deleteUser(userId: string): Promise<{ deleted: boolean }> {
    return this.call("DELETE", `/v1/users/${userId}`, undefined);
  }

  // ── 平台不可达降级 ──
  private handleUnavailable(cacheKey: string, err: unknown): VerifyResult {
    if (this.opts.failStrategy === "grace") {
      const entry = this.cache.get(cacheKey);
      const now = Date.now();
      if (entry && entry.expireAt > now && (entry.validUntil == null || entry.validUntil > now)) {
        return { ...entry.result, fromCache: true };
      }
    }
    return {
      valid: false,
      reason: "platform_unavailable",
      message: `授权服务暂不可用：${err instanceof Error ? err.message : String(err)}`,
    };
  }

  // ── 签名请求 + 响应验签（多端点自动回退）──
  private async call<T>(
    method: string,
    path: string,
    payload?: unknown,
    extraHeaders?: Record<string, string>
  ): Promise<T> {
    const body = method === "GET" || payload === undefined ? "" : JSON.stringify(payload);

    let lastErr: unknown;
    for (const idx of this.endpointOrder()) {
      let res: Response;
      try {
        res = await this.fetchSigned(this.baseUrls[idx], method, path, body, extraHeaders);
      } catch (err) {
        // 连接层失败：请求未抵达服务端，回退到下一个端点。
        // 写操作在此情形下不会重复执行，因为请求从未送达。
        lastErr = err;
        continue;
      }

      // 拿到 HTTP 响应即视为该端点可达：记忆为首选，不再回退
      // （4xx/5xx 是合法业务响应，继续回退会导致写操作重复或语义错乱）。
      this.preferred = idx;
      const text = await res.text();

      if (!res.ok) {
        let code = "HTTP_" + res.status;
        try {
          code = JSON.parse(text)?.error?.code ?? code;
        } catch {
          /* ignore */
        }
        throw new Error(code);
      }

      this.verifyResponseSignature(res, text);
      return JSON.parse(text) as T;
    }

    throw lastErr instanceof Error
      ? lastErr
      : new Error(`fetch failed: ${String(lastErr ?? "all endpoints unreachable")}`);
  }

  /** 端点尝试顺序：从上次成功的 preferred 开始，环形遍历其余端点。 */
  private endpointOrder(): number[] {
    const n = this.baseUrls.length;
    return Array.from({ length: n }, (_, i) => (this.preferred + i) % n);
  }

  private async fetchSigned(
    baseUrl: string,
    method: string,
    path: string,
    body: string,
    extraHeaders?: Record<string, string>
  ): Promise<Response> {
    const ts = Date.now().toString();
    const nonce = randomUUID();
    // 签名只对 path 本身签，不含 query。平台端用 new URL(req.url).pathname 取值一致。
    const sigPath = path.split("?")[0];
    const stringToSign = [method, sigPath, ts, nonce, sha256Hex(body)].join("\n");
    const signature = createHmac("sha256", this.opts.apiSecret)
      .update(stringToSign, "utf8")
      .digest("base64");

    return fetch(baseUrl + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": this.opts.apiKey,
        "X-Timestamp": ts,
        "X-Nonce": nonce,
        "X-Signature": signature,
        ...(extraHeaders ?? {}),
      },
      body: body || undefined,
      signal: AbortSignal.timeout(this.opts.timeoutMs ?? 5000),
    });
  }

  private verifyResponseSignature(res: Response, body: string) {
    const respTs = res.headers.get("x-resp-timestamp");
    const respSig = res.headers.get("x-resp-signature");
    if (!respTs || !respSig) throw new Error("RESP_SIGNATURE_MISSING");

    const sts = [respTs, sha256Hex(body)].join("\n");
    const expected = createHmac("sha256", this.opts.apiSecret).update(sts, "utf8").digest("base64");
    const a = Buffer.from(expected);
    const b = Buffer.from(respSig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new Error("RESP_SIGNATURE_INVALID");
    }

    // 可选：Ed25519 非对称验签（更强保障）
    if (this.opts.respPublicKey) {
      const edSig = res.headers.get("x-resp-ed25519");
      if (!edSig) throw new Error("RESP_ED25519_MISSING");
      const key = createPublicKey({
        key: Buffer.from(this.opts.respPublicKey, "base64"),
        format: "der",
        type: "spki",
      });
      const ok = nodeVerify(null, Buffer.from(sts, "utf8"), key, Buffer.from(edSig, "base64"));
      if (!ok) throw new Error("RESP_ED25519_INVALID");
    }
  }
}

export default InviteGuard;
