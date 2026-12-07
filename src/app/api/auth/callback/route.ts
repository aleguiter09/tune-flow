import { NextResponse } from "next/server";
import { fetchCurrentUser } from "@/lib/spotify/client";
import {
  getRedirectUri,
  getSpotifyCredentials,
} from "@/lib/spotify/config";
import {
  consumePkceChallenge,
  setAuthCookies,
} from "@/lib/spotify/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return NextResponse.redirect(new URL(`/?error=${error}`, request.url));
  }

  const { verifier, state: expected } = await consumePkceChallenge();
  if (!code || !verifier || !state || state !== expected) {
    return NextResponse.redirect(new URL("/?error=auth_state", request.url));
  }

  const { clientId, clientSecret, configured } = getSpotifyCredentials();
  if (!configured) {
    return NextResponse.redirect(new URL("/?error=not_configured", request.url));
  }

  const redirectUri = getRedirectUri(request.url);
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  });

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body,
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/?error=token", request.url));
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  const user = await fetchCurrentUser(tokens.access_token);
  await setAuthCookies({
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresIn: tokens.expires_in,
    user,
  });

  return NextResponse.redirect(new URL("/", request.url));
}
