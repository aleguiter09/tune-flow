import { NextResponse } from "next/server";
import { getAuthStatus, listPlaylists } from "@/lib/spotify/client";

export async function GET() {
  const status = await getAuthStatus();
  if (!status.authenticated) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const data = await listPlaylists();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error" },
      { status: 500 },
    );
  }
}
