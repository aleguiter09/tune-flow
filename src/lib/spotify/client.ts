import { cookies } from "next/headers";
import {
  DEMO_PLAYLISTS,
  DEMO_TRACKS,
  DEMO_USER,
  getDemoPlaylistTracks,
  getDemoRandomLiked,
} from "@/lib/mock-data";
import { buildPlaylistProfile, suggestPlaylistsForTracks } from "@/lib/suggest";
import type {
  AuthStatus,
  PlaylistSummary,
  SessionUser,
  Track,
} from "@/lib/types";
import { getSpotifyCredentials } from "@/lib/spotify/config";
import {
  getAccessTokenRaw,
  getExpiresAt,
  getRefreshTokenRaw,
  getStoredUser,
  isDemoMode,
  updateAccessToken,
} from "@/lib/spotify/session";

type SpotifyImage = { url: string };
type SpotifyArtist = { id: string; name: string };
type SpotifyTrack = {
  id: string;
  uri: string;
  name: string;
  duration_ms: number;
  artists: SpotifyArtist[];
  album: { name: string; images?: SpotifyImage[] };
};

const genreCache = new Map<string, string[]>();

async function refreshAccessToken(): Promise<string | null> {
  const { clientId, clientSecret, configured } = getSpotifyCredentials();
  const refresh = await getRefreshTokenRaw();
  if (!configured || !refresh) return null;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refresh,
  });

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body,
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
  };

  const jar = await cookies();
  await updateAccessToken(
    jar,
    data.access_token,
    data.expires_in,
    data.refresh_token,
  );
  return data.access_token;
}

export async function getValidAccessToken(): Promise<string | null> {
  if (await isDemoMode()) return null;
  const token = await getAccessTokenRaw();
  if (!token) return null;
  const expiresAt = await getExpiresAt();
  if (Date.now() > expiresAt - 60_000) {
    return refreshAccessToken();
  }
  return token;
}

async function spotifyFetch<T>(
  path: string,
  init?: RequestInit & { token?: string },
): Promise<T> {
  const token = init?.token ?? (await getValidAccessToken());
  if (!token) throw new Error("No autenticado con Spotify");

  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spotify ${res.status}: ${text.slice(0, 200)}`);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function mapTrack(raw: SpotifyTrack, genres: string[] = []): Track {
  return {
    id: raw.id,
    uri: raw.uri,
    name: raw.name,
    artists: raw.artists.map((a) => ({ id: a.id, name: a.name })),
    albumName: raw.album.name,
    albumImage: raw.album.images?.[0]?.url,
    durationMs: raw.duration_ms,
    genres,
  };
}

async function fetchArtistGenres(artistIds: string[], token: string) {
  const missing = artistIds.filter((id) => !genreCache.has(id));
  for (let i = 0; i < missing.length; i += 50) {
    const chunk = missing.slice(i, i + 50);
    const data = await spotifyFetch<{
      artists: { id: string; genres: string[] }[];
    }>(`/artists?ids=${chunk.join(",")}`, { token });
    for (const artist of data.artists) {
      if (artist) genreCache.set(artist.id, artist.genres ?? []);
    }
  }

  const genres = new Set<string>();
  for (const id of artistIds) {
    for (const g of genreCache.get(id) ?? []) genres.add(g);
  }
  return [...genres].slice(0, 8);
}

async function enrichTracks(
  tracks: SpotifyTrack[],
  token: string,
): Promise<Track[]> {
  const artistIds = [
    ...new Set(tracks.flatMap((t) => t.artists.map((a) => a.id))),
  ];
  // Prefetch genres in batches
  await fetchArtistGenres(artistIds, token);

  return tracks.map((raw) => {
    const genres = [
      ...new Set(
        raw.artists.flatMap((a) => genreCache.get(a.id) ?? []).slice(0, 6),
      ),
    ];
    return mapTrack(raw, genres);
  });
}

async function paginateTracks(
  firstPath: string,
  token: string,
  max = 100,
): Promise<Track[]> {
  const collected: SpotifyTrack[] = [];
  let path: string | null = firstPath;

  while (path && collected.length < max) {
    const absolute = path.startsWith("http")
      ? path
      : `https://api.spotify.com/v1${path}`;
    const res = await fetch(absolute, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Spotify ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      items: { track: SpotifyTrack | null }[] | SpotifyTrack[];
      next: string | null;
    };

    for (const item of data.items) {
      const track =
        item && typeof item === "object" && "track" in item
          ? (item as { track: SpotifyTrack | null }).track
          : (item as SpotifyTrack);
      if (track?.id) collected.push(track);
      if (collected.length >= max) break;
    }
    path = data.next;
  }

  return enrichTracks(collected.slice(0, max), token);
}

export async function getAuthStatus(): Promise<AuthStatus> {
  const { configured } = getSpotifyCredentials();
  const demo = await isDemoMode();
  if (demo) {
    return {
      authenticated: true,
      mode: "demo",
      spotifyConfigured: configured,
      user: DEMO_USER,
    };
  }

  const token = await getValidAccessToken();
  const user = await getStoredUser();
  if (token && user) {
    return {
      authenticated: true,
      mode: "live",
      spotifyConfigured: configured,
      user,
    };
  }

  return {
    authenticated: false,
    mode: "demo",
    spotifyConfigured: configured,
  };
}

export async function fetchCurrentUser(
  token: string,
): Promise<SessionUser> {
  const me = await spotifyFetch<{
    id: string;
    display_name: string | null;
    images?: SpotifyImage[];
  }>("/me", { token });
  return {
    id: me.id,
    displayName: me.display_name || me.id,
    image: me.images?.[0]?.url,
  };
}

export async function listPlaylists(): Promise<{
  mode: "live" | "demo";
  playlists: PlaylistSummary[];
}> {
  if (await isDemoMode()) {
    return { mode: "demo", playlists: DEMO_PLAYLISTS };
  }

  const token = await getValidAccessToken();
  if (!token) throw new Error("No autenticado");

  const playlists: PlaylistSummary[] = [
    {
      id: "liked",
      name: "Me gusta",
      description: "Tus canciones guardadas",
      trackCount: 0,
      owner: "tú",
      collaborative: false,
      isLiked: true,
    },
  ];

  let path: string | null = "/me/playlists?limit=50";
  while (path) {
    const absolute = path.startsWith("http")
      ? path
      : `https://api.spotify.com/v1${path}`;
    const res = await fetch(absolute, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("No se pudieron cargar las playlists");
    const data = (await res.json()) as {
      items: {
        id: string;
        name: string;
        description: string | null;
        images: SpotifyImage[];
        tracks: { total: number };
        owner: { display_name: string | null };
        collaborative: boolean;
      }[];
      next: string | null;
    };

    for (const p of data.items) {
      playlists.push({
        id: p.id,
        name: p.name,
        description: p.description ?? undefined,
        image: p.images?.[0]?.url,
        trackCount: p.tracks.total,
        owner: p.owner.display_name || "Spotify",
        collaborative: p.collaborative,
      });
    }
    path = data.next;
  }

  // Fill liked count cheaply
  try {
    const liked = await spotifyFetch<{ total: number }>(
      "/me/tracks?limit=1",
      { token },
    );
    playlists[0].trackCount = liked.total;
  } catch {
    // ignore
  }

  return { mode: "live", playlists };
}

export async function listPlaylistTracks(
  playlistId: string,
  options?: { random?: boolean },
): Promise<{ mode: "live" | "demo"; tracks: Track[] }> {
  if (await isDemoMode()) {
    const tracks = options?.random
      ? getDemoRandomLiked(10)
      : getDemoPlaylistTracks(playlistId);
    return { mode: "demo", tracks };
  }

  const token = await getValidAccessToken();
  if (!token) throw new Error("No autenticado");

  if (playlistId === "liked" || playlistId === "random-liked") {
    const tracks = await paginateTracks("/me/tracks?limit=50", token, 100);
    if (options?.random || playlistId === "random-liked") {
      const shuffled = [...tracks];
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return { mode: "live", tracks: shuffled.slice(0, 10) };
    }
    return { mode: "live", tracks };
  }

  const tracks = await paginateTracks(
    `/playlists/${playlistId}/tracks?limit=50`,
    token,
    100,
  );
  return { mode: "live", tracks };
}

export async function buildSuggestions(
  trackIds: string[],
  sourcePlaylistId?: string,
) {
  const mode = (await isDemoMode()) ? "demo" : "live";

  if (mode === "demo") {
    const flat = Object.values(DEMO_TRACKS).flat();
    const byId = new Map(flat.map((t) => [t.id, t]));
    const selected = trackIds
      .map((id) => byId.get(id))
      .filter(Boolean) as Track[];

    const profiles = DEMO_PLAYLISTS.filter((p) => !p.isLiked).map((p) =>
      buildPlaylistProfile(p, DEMO_TRACKS[p.id] ?? []),
    );

    return suggestPlaylistsForTracks(selected, profiles, {
      mode: "demo",
      excludePlaylistIds: sourcePlaylistId ? [sourcePlaylistId] : [],
    });
  }

  const token = await getValidAccessToken();
  if (!token) throw new Error("No autenticado");

  // Fetch selected tracks
  const selected: Track[] = [];
  for (let i = 0; i < trackIds.length; i += 50) {
    const chunk = trackIds.slice(i, i + 50);
    const data = await spotifyFetch<{ tracks: (SpotifyTrack | null)[] }>(
      `/tracks?ids=${chunk.join(",")}`,
      { token },
    );
    const valid = data.tracks.filter(Boolean) as SpotifyTrack[];
    selected.push(...(await enrichTracks(valid, token)));
  }

  const { playlists } = await listPlaylists();
  const destinations = playlists.filter(
    (p) => !p.isLiked && p.id !== sourcePlaylistId,
  );

  const profiles = [];
  for (const playlist of destinations.slice(0, 30)) {
    try {
      const { tracks } = await listPlaylistTracks(playlist.id);
      profiles.push(buildPlaylistProfile(playlist, tracks));
    } catch {
      profiles.push(buildPlaylistProfile(playlist, []));
    }
  }

  return suggestPlaylistsForTracks(selected, profiles, {
    mode: "live",
    excludePlaylistIds: sourcePlaylistId ? [sourcePlaylistId] : [],
  });
}

export async function addTrackToPlaylist(
  playlistId: string,
  trackUri: string,
): Promise<{ mode: "live" | "demo"; ok: true }> {
  if (await isDemoMode()) {
    return { mode: "demo", ok: true };
  }

  const token = await getValidAccessToken();
  if (!token) throw new Error("No autenticado");

  await spotifyFetch(`/playlists/${playlistId}/tracks`, {
    method: "POST",
    token,
    body: JSON.stringify({ uris: [trackUri] }),
  });

  return { mode: "live", ok: true };
}
