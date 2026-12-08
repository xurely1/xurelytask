import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "xurely-taskflow-web",
    status: "starter",
    timestamp: new Date().toISOString(),
  });
}
