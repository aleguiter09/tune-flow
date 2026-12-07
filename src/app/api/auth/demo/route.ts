import { NextResponse } from "next/server";
import { setDemoMode } from "@/lib/spotify/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { on?: boolean };
  await setDemoMode(body.on !== false);
  return NextResponse.json({ ok: true, mode: "demo" });
}
