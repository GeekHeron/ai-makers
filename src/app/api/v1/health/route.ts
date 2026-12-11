import { NextResponse } from "next/server";
import { apiSuccess } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && publicKey);
  return apiSuccess(
    { status: "ok", supabaseConfigured: configured, timestamp: new Date().toISOString() },
    "服务正常",
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
