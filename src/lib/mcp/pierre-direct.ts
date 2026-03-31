const PIERRE_MCP_URL = "https://pierre.finance/mcp";

function getApiKey(): string {
  const key = process.env.PIERRE_API_KEY;
  if (!key) throw new Error("PIERRE_API_KEY not set");
  return key;
}

function decodeByteResponse(raw: string): string {
  // Pierre MCP server encodes JSON responses as comma-separated byte values
  // e.g. "123,34,106,115,111,110..." instead of '{"json...'
  try {
    const nums = raw.split(",").map(Number);
    if (nums.some(isNaN)) return raw;
    return Buffer.from(nums).toString("utf8");
  } catch {
    return raw;
  }
}

let sessionId: string | undefined;
let requestId = 0;

async function mcpRequest(method: string, params?: Record<string, unknown>): Promise<unknown> {
  const id = ++requestId;
  const body: Record<string, unknown> = {
    jsonrpc: "2.0",
    method,
    id,
  };
  if (params) body.params = params;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
  }

  const res = await fetch(PIERRE_MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  // Capture session ID from response
  const newSessionId = res.headers.get("mcp-session-id");
  if (newSessionId) sessionId = newSessionId;

  const rawText = await res.text();

  // Pierre encodes response as comma-separated byte values
  const decoded = decodeByteResponse(rawText);

  const json = JSON.parse(decoded);
  if (json.error) {
    throw new Error(`MCP error ${json.error.code}: ${json.error.message}`);
  }
  return json.result;
}

async function initialize(): Promise<void> {
  sessionId = undefined;
  await mcpRequest("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "dashboard-financas", version: "1.0.0" },
  });
  // Send initialized notification
  const headers: Record<string, string> = {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;

  await fetch(PIERRE_MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
  });
}

export async function listTools(): Promise<Array<{ name: string; description?: string }>> {
  await initialize();
  const result = (await mcpRequest("tools/list")) as {
    tools: Array<{ name: string; description?: string }>;
  };
  return result.tools;
}

export async function callTool(
  name: string,
  args: Record<string, unknown> = {}
): Promise<unknown> {
  await initialize();
  return mcpRequest("tools/call", { name, arguments: args });
}
