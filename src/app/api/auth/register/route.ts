import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, setAuthCookie } from "@/lib/auth";
import { z } from "zod";

const input = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().min(8).max(128) });
export async function POST(request: NextRequest) {
  try {
    const data = input.parse(await request.json()); const email = data.email.toLowerCase(); const users = (await getDb()).collection("users");
    await users.createIndex({ email: 1 }, { unique: true });
    if (await users.findOne({ email })) return NextResponse.json({ error: { message: "An account with that email already exists." } }, { status: 409 });
    const result = await users.insertOne({ name: data.name, email, passwordHash: await hashPassword(data.password), role: "user", createdAt: new Date() });
    await setAuthCookie({ sub: result.insertedId.toString(), role: "user" });
    return NextResponse.json({ data: { name: data.name, email, role: "user" } }, { status: 201 });
  } catch (error) { if (error instanceof z.ZodError) return NextResponse.json({ error: { message: "Enter a valid name, email, and password of at least 8 characters." } }, { status: 400 }); return NextResponse.json({ error: { message: error instanceof Error ? error.message : "Registration failed." } }, { status: 500 }); }
}
