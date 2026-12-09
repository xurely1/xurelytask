import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};
type ToolSpec = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  action: string;
};

const tools: ToolSpec[] = [
  {
    name: "taskflow_daily_brief",
    description: "Read a daily operations brief for this TaskFlow workspace, including open tasks, overdue items and reminders due today.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    action: "daily_brief",
  },
  {
    name: "taskflow_list_tasks",
    description: "List tasks in the connected TaskFlow workspace.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 100, description: "Maximum tasks to return." } }, additionalProperties: false },
    action: "task_list",
  },
  {
    name: "taskflow_create_task",
    description: "Create a task in the connected TaskFlow workspace.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string", minLength: 1, maxLength: 240 },
        work_area: { type: "string", enum: ["personal", "household", "product_management", "ecommerce", "clinic_ops", "legal_ops", "general"] },
        due_at: { type: "string", description: "Optional ISO-8601 due date and time with timezone." },
      },
      additionalProperties: false,
    },
    action: "task_create",
  },
  {
    name: "taskflow_complete_task",
    description: "Mark a task complete by its TaskFlow task ID.",
    inputSchema: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } }, additionalProperties: false },
    action: "task_complete",
  },
  {
    name: "taskflow_list_reminders",
    description: "List scheduled and completed reminders in the connected TaskFlow workspace.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 100 } }, additionalProperties: false },
    action: "reminder_list",
  },
  {
    name: "taskflow_create_reminder",
    description: "Create a reminder. Use an ISO-8601 timestamp with timezone. Recurrence may be daily, weekly or monthly.",
    inputSchema: {
      type: "object",
      required: ["title", "due_at"],
      properties: {
        title: { type: "string", minLength: 1, maxLength: 240 },
        due_at: { type: "string", description: "ISO-8601 due date and time with timezone." },
        description: { type: "string", maxLength: 2000 },
        recurrence_rule: { type: "string", enum: ["daily", "weekly", "monthly"] },
      },
      additionalProperties: false,
    },
    action: "reminder_create",
  },
  {
    name: "taskflow_complete_reminder",
    description: "Complete a reminder. A recurring reminder is automatically moved to its next scheduled occurrence.",
    inputSchema: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } }, additionalProperties: false },
    action: "reminder_complete",
  },
  {
    name: "taskflow_list_shopping_lists",
    description: "List shopping lists in the connected TaskFlow workspace.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    action: "shopping_list_list",
  },
  {
    name: "taskflow_create_shopping_list",
    description: "Create a shopping list in the connected TaskFlow workspace.",
    inputSchema: { type: "object", required: ["name"], properties: { name: { type: "string", minLength: 1, maxLength: 120 } }, additionalProperties: false },
    action: "shopping_list_create",
  },
  {
    name: "taskflow_list_shopping_items",
    description: "List the items in a TaskFlow shopping list.",
    inputSchema: { type: "object", required: ["list_id"], properties: { list_id: { type: "string", format: "uuid" } }, additionalProperties: false },
    action: "shopping_item_list",
  },
  {
    name: "taskflow_add_shopping_item",
    description: "Add an item to a TaskFlow shopping list.",
    inputSchema: { type: "object", required: ["list_id", "name"], properties: { list_id: { type: "string", format: "uuid" }, name: { type: "string", minLength: 1, maxLength: 160 }, quantity: { type: "string", maxLength: 100 } }, additionalProperties: false },
    action: "shopping_item_add",
  },
  {
    name: "taskflow_check_shopping_item",
    description: "Mark a shopping item as purchased or unpurchased.",
    inputSchema: { type: "object", required: ["item_id"], properties: { item_id: { type: "string", format: "uuid" }, purchased: { type: "boolean", default: true } }, additionalProperties: false },
    action: "shopping_item_check",
  },
];

const toolByName = new Map(tools.map((tool) => [tool.name, tool]));

function jsonRpcError(id: JsonRpcRequest["id"], code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { status: 200 });
}
function jsonRpcResult(id: JsonRpcRequest["id"], result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result }, { status: 200 });
}
function extractBearer(request: NextRequest) {
  const value = request.headers.get("authorization") || "";
  const match = value.match(/^Bearer\s+(tf_[A-Za-z0-9_-]{30,})$/i);
  return match?.[1] || null;
}
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
async function invokeTaskFlow(tokenHash: string, action: string, args: Record<string, unknown> = {}) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("TaskFlow database connection is not configured.");
  const { data, error } = await supabase.rpc("taskflow_mcp_action", {
    p_token_hash: tokenHash,
    p_action: action,
    p_args: args,
  });
  if (error) throw new Error("TaskFlow workspace request failed: " + error.message);
  return data as Record<string, unknown> | unknown[];
}

export async function POST(request: NextRequest) {
  const token = extractBearer(request);
  if (!token) return NextResponse.json({ error: "A TaskFlow workspace API key is required." }, { status: 401 });

  const tokenHash = createHash("sha256").update(token).digest("hex");
  let body: JsonRpcRequest;
  try {
    body = await request.json() as JsonRpcRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return jsonRpcError(body.id, -32600, "Invalid JSON-RPC request.");
  }

  const accept = request.headers.get("accept") || "";
  if (!accept.includes("application/json") && !accept.includes("text/event-stream")) {
    return NextResponse.json({ error: "Accept must include application/json or text/event-stream." }, { status: 406 });
  }

  let auth: Record<string, unknown> | unknown[];
  try {
    auth = await invokeTaskFlow(tokenHash, "auth.check");
  } catch {
    return NextResponse.json({ error: "TaskFlow authentication failed." }, { status: 401 });
  }
  if (!auth || Array.isArray(auth) || auth.error || auth.ok !== true) {
    return NextResponse.json({ error: "Invalid or revoked TaskFlow API key." }, { status: 401 });
  }

  if (body.method === "notifications/initialized" || body.method === "notifications/cancelled") {
    return new NextResponse(null, { status: 202 });
  }
  if (body.method === "ping") {
    return jsonRpcResult(body.id, {});
  }
  if (body.method === "initialize") {
    const requested = typeof body.params?.protocolVersion === "string" ? body.params.protocolVersion : "2025-03-26";
    const supported = new Set(["2025-03-26", "2025-06-18", "2024-11-05"]);
    return jsonRpcResult(body.id, {
      protocolVersion: supported.has(requested) ? requested : "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "xurely-taskflow", version: "0.2.0" },
      instructions: "TaskFlow exposes only the connected workspace's tasks, reminders, shopping lists and daily brief. Customer-owned model and external API credentials are not shared by this server.",
    });
  }
  if (body.method === "tools/list") {
    return jsonRpcResult(body.id, {
      tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
    });
  }
  if (body.method === "tools/call") {
    const params = body.params || {};
    const name = typeof params.name === "string" ? params.name : "";
    const tool = toolByName.get(name);
    if (!tool) return jsonRpcError(body.id, -32602, "Unknown TaskFlow tool.");
    const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
      ? params.arguments as Record<string, unknown> : {};
    try {
      const data = await invokeTaskFlow(tokenHash, tool.action, args);
      const isError = !!(data && !Array.isArray(data) && (data as Record<string, unknown>).error);
      return jsonRpcResult(body.id, {
        content: [{ type: "text", text: JSON.stringify(data) }],
        isError,
      });
    } catch (error) {
      return jsonRpcResult(body.id, {
        content: [{ type: "text", text: error instanceof Error ? error.message : "TaskFlow tool failed." }],
        isError: true,
      });
    }
  }

  return jsonRpcError(body.id, -32601, "Method not found.");
}

export async function GET() {
  return NextResponse.json({
    service: "TaskFlow MCP",
    transport: "streamable-http",
    endpoint: "/api/mcp",
    authentication: "TaskFlow workspace API key",
    status: "ready",
  });
}
