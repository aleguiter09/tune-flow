import { NextResponse } from "next/server";
import {
  getRedirectUri,
  getSpotifyCredentials,
  SPOTIFY_SCOPES,
} from "@/lib/spotify/config";
import { setPkceChallenge } from "@/lib/spotify/session";

function base64Url(bytes: ArrayBuffer | Uint8Array) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Buffer.from(view)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function randomBase64Url(size: number) {
  return base64Url(crypto.getRandomValues(new Uint8Array(size)));
}

async function sha256(input: string) {
  const data = new TextEncoder().encode(input);
  return crypto.subtle.digest("SHA-256", data);
}

export async function GET(request: Request) {
  const { clientId, configured } = getSpotifyCredentials();
  if (!configured) {
    return NextResponse.json(
      {
        error:
          "Faltan SPOTIFY_CLIENT_ID y SPOTIFY_CLIENT_SECRET. Usa el modo demo o configura los secretos.",
      },
      { status: 400 },
    );
  }

  const verifier = randomBase64Url(32);
  const challenge = base64Url(await sha256(verifier));
  const state = randomBase64Url(16);

  await setPkceChallenge(verifier, state);

  const redirectUri = getRedirectUri(request.url);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: SPOTIFY_SCOPES,
    state,
    code_challenge_method: "S256",
    code_challenge: challenge,
  });

  return NextResponse.redirect(
    `https://accounts.spotify.com/authorize?${params.toString()}`,
  );
}
