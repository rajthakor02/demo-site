import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setAuthCookie, verifyPassword } from "@/lib/auth";
import { z } from "zod";
const input = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });
export async function POST(request: NextRequest) {
  try {
    const data = input.parse(await request.json()); const user = await (await getDb()).collection("users").findOne({ email: data.email.toLowerCase() });
    if (!user || typeof user.passwordHash !== "string" || !(await verifyPassword(data.password, user.passwordHash))) return NextResponse.json({ error: { message: "Email or password is incorrect." } }, { status: 401 });
    await setAuthCookie({ sub: user._id.toString(), role: "user" });
    return NextResponse.json({ data: { name: user.name, email: user.email, role: "user" } });
  } catch (error) { if (error instanceof z.ZodError) return NextResponse.json({ error: { message: "Enter a valid email and password." } }, { status: 400 }); return NextResponse.json({ error: { message: error instanceof Error ? error.message : "Login failed." } }, { status: 500 }); }
}
