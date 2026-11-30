import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { NextResponse } from "next/server";
export async function GET() {
  try { const rows = await (await getDb()).collection("categories").find().sort({ name: 1 }).toArray(); return NextResponse.json({ data: rows.map(row => ({ ...row, _id: row._id.toString() })) }); }
  catch (error) { return errorResponse(error); }
}
