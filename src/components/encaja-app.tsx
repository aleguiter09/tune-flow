"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Loader2, LogOut, Music2, Sparkles, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type {
  AuthStatus,
  PlaylistSummary,
  SuggestResponse,
  Track,
} from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";

type LoadState = "idle" | "loading" | "error";

export function EncajaApp() {
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [sourceId, setSourceId] = useState<string>("liked");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selected, setSelected] = useState<Record<string, Track>>({});
  const [suggestions, setSuggestions] = useState<SuggestResponse | null>(null);
  const [tracksState, setTracksState] = useState<LoadState>("idle");
  const [suggestState, setSuggestState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, true>>({});
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedList = useMemo(() => Object.values(selected), [selected]);

  async function refreshAuth() {
    const res = await fetch("/api/auth/status");
    const data = (await res.json()) as AuthStatus;
    setAuth(data);
    return data;
  }

  async function loadPlaylists() {
    const res = await fetch("/api/playlists");
    if (!res.ok) throw new Error("No se pudieron cargar las playlists");
    const data = (await res.json()) as { playlists: PlaylistSummary[] };
    setPlaylists(data.playlists);
    if (data.playlists.length && !data.playlists.find((p) => p.id === sourceId)) {
      setSourceId(data.playlists[0].id);
    }
  }

  async function loadTracks(id: string) {
    setTracksState("loading");
    setError(null);
    try {
      const isRandom = id === "random-liked";
      const path = isRandom
        ? "/api/playlists/liked/tracks?random=1"
        : `/api/playlists/${id}/tracks`;
      const res = await fetch(path);
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error || "Error al cargar canciones");
      }
      const data = (await res.json()) as { tracks: Track[] };
      setTracks(data.tracks);
      setTracksState("idle");
    } catch (e) {
      setTracks([]);
      setTracksState("error");
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  useEffect(() => {
    startTransition(async () => {
      try {
        const status = await refreshAuth();
        if (status.authenticated) {
          await loadPlaylists();
        }
      } catch {
        setError("No se pudo iniciar la sesión");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!auth?.authenticated) return;
    void loadTracks(sourceId);
    setSuggestions(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceId, auth?.authenticated, auth?.mode]);

  function toggleTrack(track: Track) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[track.id]) delete next[track.id];
      else next[track.id] = track;
      return next;
    });
  }

  function removeSelected(id: string) {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  async function enterDemo() {
    setError(null);
    await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: true }),
    });
    const status = await refreshAuth();
    if (status.authenticated) await loadPlaylists();
    setSelected({});
    setSuggestions(null);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuth(await refreshAuth());
    setPlaylists([]);
    setTracks([]);
    setSelected({});
    setSuggestions(null);
  }

  async function runSuggest() {
    if (!selectedList.length) return;
    setSuggestState("loading");
    setError(null);
    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackIds: selectedList.map((t) => t.id),
          sourcePlaylistId:
            sourceId === "random-liked" ? "liked" : sourceId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo sugerir");
      setSuggestions(data as SuggestResponse);
      setSuggestState("idle");
    } catch (e) {
      setSuggestState("error");
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  async function addToPlaylist(
    playlistId: string,
    track: Track,
    key: string,
  ) {
    setAddingKey(key);
    setError(null);
    try {
      const res = await fetch(`/api/playlists/${playlistId}/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackUri: track.uri }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo añadir");
      setAddedKeys((prev) => ({ ...prev, [key]: true }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al añadir");
    } finally {
      setAddingKey(null);
    }
  }

  if (!auth || pending) {
    return (
      <div className="flex flex-1 items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        Cargando Encaja…
      </div>
    );
  }

  if (!auth.authenticated) {
    return (
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(34,120,90,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(210,140,60,0.16),transparent_50%)]" />
        <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
          <div className="space-y-4">
            <p className="font-[family-name:var(--font-display)] text-5xl tracking-tight text-[var(--ink)] sm:text-6xl">
              Encaja
            </p>
            <h1 className="max-w-xl text-2xl font-medium leading-snug text-[var(--ink)]/90 sm:text-3xl">
              Elige canciones de tus Me gusta y descubre en qué playlist ya
              creada encajan.
            </h1>
            <p className="max-w-lg text-base text-[var(--ink)]/65">
              Una sola pantalla: fuente a la izquierda, selección en el centro,
              sugerencias a la derecha. Añades con un clic y se refleja en
              Spotify.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {auth.spotifyConfigured ? (
              <a
                href="/api/auth/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-[var(--leaf)] text-white hover:bg-[var(--leaf)]/90",
                )}
              >
                Conectar con Spotify
              </a>
            ) : (
              <Button
                size="lg"
                className="bg-[var(--leaf)] text-white hover:bg-[var(--leaf)]/90"
                onClick={() => void enterDemo()}
              >
                Probar con datos de ejemplo
              </Button>
            )}
            {auth.spotifyConfigured && (
              <Button variant="outline" size="lg" onClick={() => void enterDemo()}>
                Modo demo
              </Button>
            )}
          </div>
          {!auth.spotifyConfigured && (
            <p className="text-sm text-[var(--ink)]/55">
              Sin credenciales de Spotify aún: puedes explorar el flujo con
              datos de ejemplo. Cuando configures{" "}
              <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">
                SPOTIFY_CLIENT_ID
              </code>{" "}
              y{" "}
              <code className="rounded bg-black/5 px-1.5 py-0.5 text-xs">
                SPOTIFY_CLIENT_SECRET
              </code>
              , conectas tu cuenta real.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,120,90,0.12),transparent_45%),linear-gradient(180deg,rgba(248,244,236,0.9),rgba(236,242,238,0.95))]" />

      <header className="relative z-10 flex items-center justify-between gap-4 border-b border-[var(--ink)]/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-[var(--leaf)] text-white shadow-sm">
            <Music2 className="size-4" />
          </div>
          <div>
            <p className="font-[family-name:var(--font-display)] text-xl leading-none text-[var(--ink)]">
              Encaja
            </p>
            <p className="text-xs text-[var(--ink)]/55">
              {auth.mode === "demo" ? "Datos de ejemplo" : "Cuenta Spotify"}
              {auth.user ? ` · ${auth.user.displayName}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {auth.mode === "demo" && auth.spotifyConfigured && (
            <a
              href="/api/auth/login"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Conectar Spotify
            </a>
          )}
          {auth.mode === "live" && (
            <Button variant="outline" size="sm" onClick={() => void enterDemo()}>
              Demo
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            <LogOut className="size-4" />
            Salir
          </Button>
        </div>
      </header>

      {error && (
        <div className="relative z-10 border-b border-amber-700/20 bg-amber-50 px-4 py-2 text-sm text-amber-950 sm:px-6">
          {error}
        </div>
      )}

      {auth.mode === "demo" && (
        <div className="relative z-10 border-b border-[var(--leaf)]/20 bg-[var(--leaf)]/8 px-4 py-2 text-sm text-[var(--ink)]/75 sm:px-6">
          Estás en <strong className="font-medium">datos de ejemplo</strong>.
          Las adiciones no tocan Spotify real.
        </div>
      )}

      <main className="relative z-10 grid min-h-0 flex-1 gap-0 lg:grid-cols-3">
        {/* Left: source */}
        <section className="flex min-h-0 flex-col border-b border-[var(--ink)]/10 lg:border-b-0 lg:border-r">
          <div className="space-y-3 p-4 sm:p-5">
            <div>
              <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--ink)]/45">
                Fuente
              </h2>
              <p className="mt-1 text-sm text-[var(--ink)]/65">
                Elige de dónde sacar canciones.
              </p>
            </div>
            <Select value={sourceId} onValueChange={(v) => v && setSourceId(v)}>
              <SelectTrigger className="w-full bg-white/70">
                <SelectValue placeholder="Playlist" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="random-liked">
                  Aleatorio desde Me gusta
                </SelectItem>
                {playlists.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Separator />
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-1 p-3">
              {tracksState === "loading" && (
                <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Cargando canciones…
                </p>
              )}
              {tracksState !== "loading" && tracks.length === 0 && (
                <p className="p-3 text-sm text-muted-foreground">
                  No hay canciones en esta fuente.
                </p>
              )}
              {tracks.map((track) => {
                const checked = Boolean(selected[track.id]);
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => toggleTrack(track)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      checked
                        ? "bg-[var(--leaf)]/12"
                        : "hover:bg-black/[0.03]",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      className="mt-1"
                      tabIndex={-1}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--ink)]">
                        {track.name}
                      </span>
                      <span className="block truncate text-xs text-[var(--ink)]/55">
                        {track.artists.map((a) => a.name).join(", ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--ink)]/40">
                      {formatDuration(track.durationMs)}
                    </span>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </section>

        {/* Center: selection */}
        <section className="flex min-h-0 flex-col border-b border-[var(--ink)]/10 lg:border-b-0 lg:border-r">
          <div className="space-y-1 p-4 sm:p-5">
            <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--ink)]/45">
              Selección
            </h2>
            <p className="text-sm text-[var(--ink)]/65">
              {selectedList.length === 0
                ? "Marca canciones a la izquierda."
                : `${selectedList.length} canción${selectedList.length === 1 ? "" : "es"} lista${selectedList.length === 1 ? "" : "s"} para sugerir.`}
            </p>
          </div>
          <Separator />
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-2 p-4">
              {selectedList.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[var(--ink)]/15 bg-white/40 px-4 py-10 text-center text-sm text-[var(--ink)]/50">
                  Aquí aparecerán las canciones que elijas.
                </div>
              )}
              {selectedList.map((track) => (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/70 px-3 py-2.5 shadow-sm shadow-black/5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{track.name}</p>
                    <p className="truncate text-xs text-[var(--ink)]/55">
                      {track.artists.map((a) => a.name).join(", ")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSelected(track.id)}
                  >
                    Quitar
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="border-t border-[var(--ink)]/10 p-4">
            <Button
              className="w-full bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--ink)]/90"
              size="lg"
              disabled={!selectedList.length || suggestState === "loading"}
              onClick={() => void runSuggest()}
            >
              {suggestState === "loading" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sugiriendo…
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  Sugerir playlists
                </>
              )}
            </Button>
          </div>
        </section>

        {/* Right: suggestions */}
        <section className="flex min-h-0 flex-col">
          <div className="space-y-1 p-4 sm:p-5">
            <h2 className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--ink)]/45">
              Destino
            </h2>
            <p className="text-sm text-[var(--ink)]/65">
              Dónde encaja cada canción — y añadirla a Spotify.
            </p>
          </div>
          <Separator />
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-4 p-4">
              {!suggestions && (
                <div className="rounded-2xl border border-dashed border-[var(--ink)]/15 bg-white/40 px-4 py-10 text-center text-sm text-[var(--ink)]/50">
                  Pulsa <span className="font-medium text-[var(--ink)]/70">Sugerir playlists</span> para ver el flujo.
                </div>
              )}

              {suggestions?.heterogeneous && (
                <div className="rounded-xl border border-amber-700/15 bg-amber-50/80 px-3 py-3 text-sm text-amber-950">
                  {suggestions.heterogeneousMessage}
                </div>
              )}

              {suggestions?.results.map((result) => (
                <article
                  key={result.track.id}
                  className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl bg-white/75 p-4 shadow-sm shadow-black/5 duration-500"
                >
                  <div className="mb-3">
                    <p className="font-medium text-[var(--ink)]">
                      {result.track.name}
                    </p>
                    <p className="text-xs text-[var(--ink)]/55">
                      {result.track.artists.map((a) => a.name).join(", ")}
                    </p>
                    {result.dispersionNote && (
                      <p className="mt-2 text-xs text-amber-800">
                        {result.dispersionNote}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    {result.suggestions.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        No encontramos un buen destino entre tus playlists.
                      </p>
                    )}
                    {result.suggestions.map((s, index) => {
                      const key = `${result.track.id}:${s.playlist.id}`;
                      const added = Boolean(addedKeys[key]);
                      const scorePct = Math.round(s.score * 100);
                      return (
                        <div
                          key={key}
                          className="flex flex-col gap-2 rounded-xl border border-[var(--ink)]/8 bg-[var(--paper)]/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-medium">
                                {s.playlist.name}
                              </p>
                              <Badge variant="secondary" className="font-normal">
                                {index === 0 ? "Mejor encaje" : `${scorePct}%`}
                              </Badge>
                            </div>
                            <p className="text-xs text-[var(--ink)]/55">
                              {s.reasons[0]}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant={added ? "secondary" : "default"}
                            disabled={added || addingKey === key}
                            className={cn(
                              !added &&
                                "bg-[var(--leaf)] text-white hover:bg-[var(--leaf)]/90",
                            )}
                            onClick={() =>
                              void addToPlaylist(
                                s.playlist.id,
                                result.track,
                                key,
                              )
                            }
                          >
                            {addingKey === key ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : added ? (
                              "Añadida"
                            ) : (
                              <>
                                <Plus className="size-4" />
                                Añadir
                              </>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </ScrollArea>
        </section>
      </main>
    </div>
  );
}
