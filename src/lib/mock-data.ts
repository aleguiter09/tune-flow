import type { PlaylistSummary, Track } from "@/lib/types";

export const DEMO_USER = {
  id: "demo-user",
  displayName: "Alex Demo",
  image: undefined as string | undefined,
};

export const DEMO_PLAYLISTS: PlaylistSummary[] = [
  {
    id: "liked",
    name: "Me gusta",
    description: "Tus canciones guardadas",
    trackCount: 12,
    owner: "Alex Demo",
    collaborative: false,
    isLiked: true,
  },
  {
    id: "pl-gym",
    name: "Gym brutal",
    description: "Energía alta para entrenar",
    trackCount: 8,
    owner: "Alex Demo",
    collaborative: false,
  },
  {
    id: "pl-chill",
    name: "Chill nocturno",
    description: "Suave para cerrar el día",
    trackCount: 7,
    owner: "Alex Demo",
    collaborative: false,
  },
  {
    id: "pl-indie",
    name: "Indie roadtrip",
    description: "Guitarras y ventanas bajadas",
    trackCount: 6,
    owner: "Alex Demo",
    collaborative: false,
  },
  {
    id: "pl-club",
    name: "Club 2AM",
    description: "Electrónica y bajos",
    trackCount: 6,
    owner: "Alex Demo",
    collaborative: false,
  },
  {
    id: "pl-focus",
    name: "Focus deep",
    description: "Instrumental para concentrarte",
    trackCount: 5,
    owner: "Alex Demo",
    collaborative: false,
  },
];

const t = (
  id: string,
  name: string,
  artists: string[],
  album: string,
  genres: string[],
  durationMs: number,
): Track => ({
  id,
  uri: `spotify:track:${id}`,
  name,
  artists: artists.map((name, i) => ({ id: `${id}-a${i}`, name })),
  albumName: album,
  durationMs,
  genres,
});

export const DEMO_TRACKS: Record<string, Track[]> = {
  liked: [
    t("lk1", "Midnight Surge", ["Nova Pulse"], "Afterglow", ["electronic", "dance"], 214000),
    t("lk2", "Broken Strings", ["Cedar Lane"], "Front Porch", ["indie", "rock"], 198000),
    t("lk3", "Soft Rain Window", ["Mira Vale"], "Quiet Hours", ["chill", "ambient"], 241000),
    t("lk4", "Iron Lung", ["Kilo Drill"], "Heavy Set", ["rock", "metal"], 187000),
    t("lk5", "Neon Alley", ["DJ Arco"], "City Grid", ["electronic", "house"], 223000),
    t("lk6", "Paper Planes", ["The Willow Boys"], "Open Road", ["indie", "folk"], 205000),
    t("lk7", "Low Battery Lullaby", ["Studio 9"], "Desk Lamp", ["focus", "ambient"], 256000),
    t("lk8", "Heartbeat Tempo", ["Pulse Unit"], "Cardio", ["electronic", "workout"], 192000),
    t("lk9", "Dusty Boots", ["Highway Kin"], "Mile Markers", ["indie", "americana"], 231000),
    t("lk10", "Velvet Static", ["Night Harbor"], "Harbor Lights", ["chill", "electronic"], 218000),
    t("lk11", "Firewall", ["Red Circuit"], "Overclock", ["rock", "electronic"], 201000),
    t("lk12", "Coffee Steam", ["Anna Kline"], "Morning Notes", ["focus", "indie"], 189000),
  ],
  "pl-gym": [
    t("g1", "Max Rep", ["Kilo Drill"], "Heavy Set", ["rock", "metal"], 176000),
    t("g2", "Sprint Protocol", ["Pulse Unit"], "Cardio", ["electronic", "workout"], 184000),
    t("g3", "No Excuses", ["Iron Choir"], "Plate Day", ["rock", "workout"], 199000),
    t("g4", "Dropset", ["DJ Arco"], "City Grid", ["electronic", "house"], 210000),
    t("g5", "Adrenaline Tax", ["Nova Pulse"], "Afterglow", ["electronic", "dance"], 203000),
    t("g6", "Cage Match", ["Red Circuit"], "Overclock", ["rock", "electronic"], 194000),
    t("g7", "Last Set Anthem", ["Kilo Drill"], "Heavy Set", ["rock", "metal"], 188000),
    t("g8", "Voltage", ["Pulse Unit"], "Cardio", ["electronic", "workout"], 179000),
  ],
  "pl-chill": [
    t("c1", "Blue Hour", ["Mira Vale"], "Quiet Hours", ["chill", "ambient"], 248000),
    t("c2", "Harbor Drift", ["Night Harbor"], "Harbor Lights", ["chill", "electronic"], 232000),
    t("c3", "Slow Fade", ["Anna Kline"], "Morning Notes", ["chill", "indie"], 221000),
    t("c4", "Lamp Glow", ["Studio 9"], "Desk Lamp", ["ambient", "focus"], 260000),
    t("c5", "Window Seat", ["Mira Vale"], "Quiet Hours", ["chill", "ambient"], 239000),
    t("c6", "Soft Circuit", ["Night Harbor"], "Harbor Lights", ["chill", "electronic"], 227000),
    t("c7", "Tea & Static", ["Anna Kline"], "Morning Notes", ["chill", "indie"], 215000),
  ],
  "pl-indie": [
    t("i1", "Backseat Maps", ["The Willow Boys"], "Open Road", ["indie", "folk"], 208000),
    t("i2", "Sunroof Season", ["Cedar Lane"], "Front Porch", ["indie", "rock"], 196000),
    t("i3", "County Line", ["Highway Kin"], "Mile Markers", ["indie", "americana"], 224000),
    t("i4", "Cassette Summer", ["The Willow Boys"], "Open Road", ["indie", "folk"], 212000),
    t("i5", "Porch Light", ["Cedar Lane"], "Front Porch", ["indie", "rock"], 201000),
    t("i6", "Two-Lane Promise", ["Highway Kin"], "Mile Markers", ["indie", "americana"], 229000),
  ],
  "pl-club": [
    t("cl1", "Bassline Passport", ["DJ Arco"], "City Grid", ["electronic", "house"], 228000),
    t("cl2", "Afterparty Protocol", ["Nova Pulse"], "Afterglow", ["electronic", "dance"], 219000),
    t("cl3", "Warehouse Pulse", ["Pulse Unit"], "Cardio", ["electronic", "workout"], 206000),
    t("cl4", "Mirrorball Math", ["DJ Arco"], "City Grid", ["electronic", "house"], 234000),
    t("cl5", "Late Checkout", ["Nova Pulse"], "Afterglow", ["electronic", "dance"], 211000),
    t("cl6", "Sub Frequency", ["Red Circuit"], "Overclock", ["electronic", "rock"], 197000),
  ],
  "pl-focus": [
    t("f1", "Deep Work Loop", ["Studio 9"], "Desk Lamp", ["focus", "ambient"], 274000),
    t("f2", "Pencil Scratch", ["Anna Kline"], "Morning Notes", ["focus", "indie"], 198000),
    t("f3", "Quiet Cursor", ["Studio 9"], "Desk Lamp", ["focus", "ambient"], 266000),
    t("f4", "Margin Notes", ["Mira Vale"], "Quiet Hours", ["ambient", "chill"], 245000),
    t("f5", "Task Stack", ["Anna Kline"], "Morning Notes", ["focus", "indie"], 191000),
  ],
};

export function getDemoPlaylistTracks(playlistId: string): Track[] {
  return DEMO_TRACKS[playlistId] ?? [];
}

export function getDemoRandomLiked(count = 10): Track[] {
  const liked = [...DEMO_TRACKS.liked];
  for (let i = liked.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [liked[i], liked[j]] = [liked[j], liked[i]];
  }
  return liked.slice(0, Math.min(count, liked.length));
}
