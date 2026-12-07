import { cookies } from "next/headers";
import type { SessionUser } from "@/lib/types";

const ACCESS = "encaja_access";
const REFRESH = "encaja_refresh";
const EXPIRES = "encaja_expires";
const USER = "encaja_user";
const DEMO = "encaja_demo";
const VERIFIER = "encaja_verifier";
const STATE = "encaja_state";

const secure = process.env.NODE_ENV === "production";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

function baseOpts(maxAge?: number) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    ...(typeof maxAge === "number" ? { maxAge } : {}),
  };
}

export async function setAuthCookies(params: {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  user: SessionUser;
}) {
  const jar = await cookies();
  const expiresAt = Date.now() + params.expiresIn * 1000;
  jar.set(ACCESS, params.accessToken, baseOpts(60 * 60 * 24 * 30));
  if (params.refreshToken) {
    jar.set(REFRESH, params.refreshToken, baseOpts(60 * 60 * 24 * 30));
  }
  jar.set(EXPIRES, String(expiresAt), baseOpts(60 * 60 * 24 * 30));
  jar.set(USER, JSON.stringify(params.user), baseOpts(60 * 60 * 24 * 30));
  jar.delete(DEMO);
}

export async function clearAuthCookies() {
  const jar = await cookies();
  for (const name of [ACCESS, REFRESH, EXPIRES, USER, DEMO, VERIFIER, STATE]) {
    jar.delete(name);
  }
}

export async function setDemoMode(on: boolean) {
  const jar = await cookies();
  if (on) {
    jar.set(DEMO, "1", baseOpts(60 * 60 * 24 * 30));
    jar.delete(ACCESS);
    jar.delete(REFRESH);
    jar.delete(EXPIRES);
    jar.delete(USER);
  } else {
    jar.delete(DEMO);
  }
}

export async function isDemoMode() {
  const jar = await cookies();
  return jar.get(DEMO)?.value === "1";
}

export async function getStoredUser(): Promise<SessionUser | undefined> {
  const jar = await cookies();
  const raw = jar.get(USER)?.value;
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return undefined;
  }
}

export async function getAccessTokenRaw() {
  const jar = await cookies();
  return jar.get(ACCESS)?.value;
}

export async function getRefreshTokenRaw() {
  const jar = await cookies();
  return jar.get(REFRESH)?.value;
}

export async function getExpiresAt() {
  const jar = await cookies();
  const v = jar.get(EXPIRES)?.value;
  return v ? Number(v) : 0;
}

export async function setPkceChallenge(verifier: string, state: string) {
  const jar = await cookies();
  jar.set(VERIFIER, verifier, baseOpts(60 * 10));
  jar.set(STATE, state, baseOpts(60 * 10));
}

export async function consumePkceChallenge() {
  const jar = await cookies();
  const verifier = jar.get(VERIFIER)?.value;
  const state = jar.get(STATE)?.value;
  jar.delete(VERIFIER);
  jar.delete(STATE);
  return { verifier, state };
}

export async function updateAccessToken(
  jar: CookieStore,
  accessToken: string,
  expiresIn: number,
  refreshToken?: string,
) {
  const expiresAt = Date.now() + expiresIn * 1000;
  jar.set(ACCESS, accessToken, baseOpts(60 * 60 * 24 * 30));
  jar.set(EXPIRES, String(expiresAt), baseOpts(60 * 60 * 24 * 30));
  if (refreshToken) {
    jar.set(REFRESH, refreshToken, baseOpts(60 * 60 * 24 * 30));
  }
}
