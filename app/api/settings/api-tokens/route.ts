import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCOPES = [
  "brief:read",
  "tasks:read", "tasks:write",
  "reminders:read", "reminders:write",
  "shopping:read", "shopping:write",
];

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  const workspaceId = request.nextUrl.searchParams.get("workspace_id");
  if (!workspaceId) return NextResponse.json({ error: "workspace_id is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("workspace_api_tokens")
    .select("id,name,scopes,last_used_at,revoked_at,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ tokens: data || [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  let body: { workspaceId?: string; name?: string };
  try { body = await request.json() as { workspaceId?: string; name?: string }; }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  const workspaceId = body.workspaceId?.trim();
  const name = body.name?.trim();
  if (!workspaceId || !name || name.length > 80) {
    return NextResponse.json({ error: "A workspace ID and key name (1–80 characters) are required." }, { status: 400 });
  }

  const token = "tf_" + randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data, error } = await supabase.rpc("create_workspace_api_token", {
    p_workspace_id: workspaceId,
    p_name: name,
    p_token_hash: tokenHash,
    p_scopes: SCOPES,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ token, metadata: data, message: "Copy this key now. It will not be shown again." }, { status: 201 });
}
