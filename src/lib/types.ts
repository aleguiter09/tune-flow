export type ArtistRef = {
  id: string;
  name: string;
};

export type Track = {
  id: string;
  uri: string;
  name: string;
  artists: ArtistRef[];
  albumName: string;
  albumImage?: string;
  durationMs: number;
  genres: string[];
};

export type PlaylistSummary = {
  id: string;
  name: string;
  description?: string;
  image?: string;
  trackCount: number;
  owner: string;
  collaborative: boolean;
  isLiked?: boolean;
};

export type PlaylistProfile = {
  playlist: PlaylistSummary;
  artistIds: Record<string, number>;
  artistNames: Record<string, number>;
  genres: Record<string, number>;
  trackIds: Set<string> | string[];
};

export type FitSuggestion = {
  playlist: PlaylistSummary;
  score: number;
  reasons: string[];
  alreadyInPlaylist: boolean;
};

export type TrackSuggestions = {
  track: Track;
  suggestions: FitSuggestion[];
  dispersionNote?: string;
};

export type SuggestResponse = {
  mode: "live" | "demo";
  results: TrackSuggestions[];
  heterogeneous: boolean;
  heterogeneousMessage?: string;
};

export type SessionUser = {
  id: string;
  displayName: string;
  image?: string;
};

export type AuthStatus = {
  authenticated: boolean;
  mode: "live" | "demo";
  spotifyConfigured: boolean;
  user?: SessionUser;
};
