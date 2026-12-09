# TaskFlow remote MCP connection for OpenClaw

## Architecture

TaskFlow exposes a stateless remote MCP server at:

`https://taskflow.xurely.co/api/mcp`

OpenClaw connects to the remote server using Streamable HTTP. TaskFlow remains the system of record for workspace tasks, reminders, shopping lists and daily briefs. OpenClaw is an optional customer-operated agent runtime; it is not required to use the TaskFlow web workspace.

## What the TaskFlow key grants

A workspace owner or administrator creates a key in Dashboard → Connections. The raw key is shown once. TaskFlow stores only its SHA-256 hash, records its label/scopes/last use, and supports revocation.

The current key scopes are:
- `brief:read`
- `tasks:read` and `tasks:write`
- `reminders:read` and `reminders:write`
- `shopping:read` and `shopping:write`

MCP tools can:
- read the daily operations brief;
- list, create and complete tasks;
- list, create and complete reminders (including the next occurrence for recurring reminders);
- list/create shopping lists, list items, add items and mark them purchased.

The key is restricted to one TaskFlow workspace. It does not grant database access, arbitrary SQL, shell/terminal execution, access to other workspaces, or access to the customer's OpenClaw Gateway.

## OpenClaw setup

Set `TASKFLOW_API_KEY` in the environment of the OpenClaw Gateway process using the secret mechanism for that installation. Do not commit the value in a shared config file.

Add a remote MCP server under `mcp.servers`:

```json5
{
  mcp: {
    servers: {
      taskflow: {
        url: "https://taskflow.xurely.co/api/mcp",
        transport: "streamable-http",
        enabled: true,
        headers: {
          Authorization: "Bearer ${TASKFLOW_API_KEY}",
        },
        toolFilter: {
          include: ["taskflow_*"],
        },
      },
    },
  },
}
```

Then check the connection from the Gateway installation:

```bash
openclaw mcp doctor taskflow --probe
```

OpenClaw supports remote Streamable HTTP MCP servers, custom authorization headers and tool filters under `mcp.servers`. See the [OpenClaw MCP connection guide](https://docs.openclaw.ai/tools/mcp) and [transport reference](https://docs.openclaw.ai/cli/mcp/transports).

## Cost and account ownership

OpenClaw is open-source software that customers self-host. The customer remains responsible for:
- hosting and operating the OpenClaw Gateway;
- model-provider accounts, API keys and token charges;
- messaging channels and any charges those services apply;
- credentials and permissions for external APIs such as Jira, Linear, Shopify or calendar services.

TaskFlow provides the workspace, orchestration layer and scoped TaskFlow MCP endpoint. It does not bundle or resell third-party API usage.

## Security boundary

Do not ask customers to paste their personal OpenClaw Gateway bearer token into TaskFlow. OpenClaw's Gateway bearer credential is a high-privilege operator credential. The MCP connection uses a separate TaskFlow-issued, workspace-scoped key which customers can revoke in TaskFlow.

The endpoint's allowlist is intentionally limited to TaskFlow's own task/reminder/shopping/brief records. Do not add arbitrary SQL, shell tools, external service writes, or clinical/legal decision actions to this key.

## MVP boundaries

- The Personal pack includes native tasks, due dates, in-app daily brief, reminders/recurrence and shopping lists.
- Product Manager, E-commerce, Clinic Operations and Legal Operations are workflow templates/checklists, not live vendor API integrations.
- The remote MCP tools manage TaskFlow data only. External APIs remain customer-owned and require separate adapters and scopes before TaskFlow can call them.
- Clinic workflows are non-clinical administration only; legal workflows are operational checklists/deadlines only.
- Daily summaries currently appear in the web workspace and can be read through MCP. Scheduled email/chat/push delivery still requires a background notification worker.
