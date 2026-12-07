import { NextResponse } from "next/server";
import { addTrackToPlaylist, getAuthStatus } from "@/lib/spotify/client";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const status = await getAuthStatus();
  if (!status.authenticated) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as { trackUri?: string };

  if (!body.trackUri) {
    return NextResponse.json({ error: "Falta trackUri" }, { status: 400 });
  }

  if (id === "liked") {
    return NextResponse.json(
      { error: "Elige una playlist creada, no Me gusta" },
      { status: 400 },
    );
  }

  try {
    const data = await addTrackToPlaylist(id, body.trackUri);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error" },
      { status: 500 },
    );
  }
}
