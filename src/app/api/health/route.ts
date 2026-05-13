import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const { ok } = await rateLimit(`health:${ip}`, 120);
  if (!ok) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  return NextResponse.json({ ok: true });
}
