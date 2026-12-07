import type {
  FitSuggestion,
  PlaylistProfile,
  PlaylistSummary,
  SuggestResponse,
  Track,
  TrackSuggestions,
} from "@/lib/types";

function topKeys(map: Record<string, number>, n = 5): string[] {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

function hasTrack(profile: PlaylistProfile, trackId: string) {
  if (profile.trackIds instanceof Set) return profile.trackIds.has(trackId);
  return profile.trackIds.includes(trackId);
}

export function buildPlaylistProfile(
  playlist: PlaylistSummary,
  tracks: Track[],
): PlaylistProfile {
  const artistIds: Record<string, number> = {};
  const artistNames: Record<string, number> = {};
  const genres: Record<string, number> = {};
  const trackIds = new Set<string>();

  for (const track of tracks) {
    trackIds.add(track.id);
    for (const artist of track.artists) {
      artistIds[artist.id] = (artistIds[artist.id] ?? 0) + 1;
      artistNames[artist.name] = (artistNames[artist.name] ?? 0) + 1;
    }
    for (const genre of track.genres) {
      const key = genre.toLowerCase();
      genres[key] = (genres[key] ?? 0) + 1;
    }
  }

  return { playlist, artistIds, artistNames, genres, trackIds };
}

function scoreTrackAgainstPlaylist(
  track: Track,
  profile: PlaylistProfile,
): FitSuggestion {
  const reasons: string[] = [];
  let score = 0;

  const sharedArtists = track.artists.filter(
    (a) => profile.artistIds[a.id] || profile.artistNames[a.name],
  );
  if (sharedArtists.length > 0) {
    score += 0.55 * Math.min(sharedArtists.length, 2);
    reasons.push(
      sharedArtists.length === 1
        ? `Comparte artista: ${sharedArtists[0].name}`
        : `Comparte artistas: ${sharedArtists.map((a) => a.name).join(", ")}`,
    );
  }

  const trackGenres = new Set(track.genres.map((g) => g.toLowerCase()));
  const sharedGenres = [...trackGenres].filter((g) => profile.genres[g]);
  if (sharedGenres.length > 0) {
    score += 0.35 * Math.min(sharedGenres.length / 2, 1);
    reasons.push(`Géneros en común: ${sharedGenres.slice(0, 3).join(", ")}`);
  }

  const topPlaylistGenres = topKeys(profile.genres, 3);
  if (reasons.length === 0 && topPlaylistGenres.length > 0) {
    reasons.push(`Perfil de la playlist: ${topPlaylistGenres.join(", ")}`);
  }

  if (reasons.length === 0) {
    reasons.push("Poco solapamiento con esta playlist");
  }

  // Mild novelty bonus so empty overlap doesn't all look identical at 0
  score = Math.min(1, score);

  return {
    playlist: profile.playlist,
    score,
    reasons,
    alreadyInPlaylist: hasTrack(profile, track.id),
  };
}

function genreVector(track: Track): Record<string, number> {
  const v: Record<string, number> = {};
  for (const g of track.genres) v[g.toLowerCase()] = 1;
  return v;
}

function cosine(a: Record<string, number>, b: Record<string, number>) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const k of keys) {
    const av = a[k] ?? 0;
    const bv = b[k] ?? 0;
    dot += av * bv;
    na += av * av;
    nb += bv * bv;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function detectHeterogeneous(tracks: Track[]): {
  heterogeneous: boolean;
  message?: string;
} {
  if (tracks.length < 2) return { heterogeneous: false };

  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < tracks.length; i += 1) {
    for (let j = i + 1; j < tracks.length; j += 1) {
      sum += cosine(genreVector(tracks[i]), genreVector(tracks[j]));
      pairs += 1;
    }
  }
  const avg = pairs ? sum / pairs : 1;
  if (avg >= 0.25) return { heterogeneous: false };

  return {
    heterogeneous: true,
    message:
      "Las canciones seleccionadas son bastante distintas entre sí. Las sugerencias van por canción: no hace falta meterlas todas en la misma playlist.",
  };
}

export function suggestPlaylistsForTracks(
  tracks: Track[],
  profiles: PlaylistProfile[],
  options?: { mode?: "live" | "demo"; excludePlaylistIds?: string[] },
): SuggestResponse {
  const exclude = new Set(options?.excludePlaylistIds ?? []);
  const candidates = profiles.filter(
    (p) => !p.playlist.isLiked && !exclude.has(p.playlist.id),
  );

  const { heterogeneous, message } = detectHeterogeneous(tracks);

  const results: TrackSuggestions[] = tracks.map((track) => {
    const suggestions = candidates
      .map((profile) => scoreTrackAgainstPlaylist(track, profile))
      .filter((s) => !s.alreadyInPlaylist)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return {
      track,
      suggestions,
      dispersionNote:
        suggestions[0] && suggestions[0].score < 0.2
          ? "Encaje flojo: esta canción no se parece mucho a tus playlists actuales."
          : undefined,
    };
  });

  return {
    mode: options?.mode ?? "demo",
    results,
    heterogeneous,
    heterogeneousMessage: message,
  };
}
