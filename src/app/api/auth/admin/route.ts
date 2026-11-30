import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { setAuthCookie } from "@/lib/auth";
import { z } from "zod";
const input = z.object({ email: z.string().trim().min(1).max(254), password: z.string().min(1).max(256) });
function equal(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
export async function POST(request: NextRequest) {
  try {
    const { email: id, password } = input.parse(await request.json()); const adminId = process.env.ADMIN_ID ?? process.env.ADMIN_EMAIL; const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminId || !adminPassword) return NextResponse.json({ error: { message: "Admin sign-in is not configured. Set ADMIN_ID and ADMIN_PASSWORD." } }, { status: 503 });
    if (!equal(id.toLowerCase(), adminId.toLowerCase()) || !equal(password, adminPassword)) return NextResponse.json({ error: { message: "ID or password is incorrect." } }, { status: 401 });
    await setAuthCookie({ sub: "admin", role: "admin" }); return NextResponse.json({ data: { role: "admin" } });
  } catch (error) { if (error instanceof z.ZodError) return NextResponse.json({ error: { message: "Enter a valid email and password." } }, { status: 400 }); return NextResponse.json({ error: { message: error instanceof Error ? error.message : "Admin login failed." } }, { status: 500 }); }
}
