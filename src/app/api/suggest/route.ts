import { NextResponse } from "next/server";
import { buildSuggestions, getAuthStatus } from "@/lib/spotify/client";

export async function POST(request: Request) {
  const status = await getAuthStatus();
  if (!status.authenticated) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = (await request.json()) as {
    trackIds?: string[];
    sourcePlaylistId?: string;
  };

  if (!body.trackIds?.length) {
    return NextResponse.json(
      { error: "Selecciona al menos una canción" },
      { status: 400 },
    );
  }

  try {
    const data = await buildSuggestions(body.trackIds, body.sourcePlaylistId);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error" },
      { status: 500 },
    );
  }
}
