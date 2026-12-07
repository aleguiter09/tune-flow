import { NextResponse } from "next/server";
import { getAuthStatus, listPlaylistTracks } from "@/lib/spotify/client";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const status = await getAuthStatus();
  if (!status.authenticated) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await context.params;
  const url = new URL(request.url);
  const random = url.searchParams.get("random") === "1" || id === "random-liked";

  try {
    const data = await listPlaylistTracks(random ? "liked" : id, { random });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error" },
      { status: 500 },
    );
  }
}
