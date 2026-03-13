#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { UPCVClient } from "./client/upcv-client.js";
import { registerResumeTools } from "./tools/resume.js";
import { registerCampusTools } from "./tools/campus.js";
import { registerResources } from "./resources/index.js";
import { registerPrompts } from "./prompts/index.js";

function parseArgs(): { apiKey: string; apiUrl: string } {
  const args = process.argv.slice(2);
  let apiKey = process.env.UPCV_API_KEY ?? "";
  let apiUrl = process.env.UPCV_API_URL ?? "https://clawjob.upcv.tech";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--api-key" && args[i + 1]) {
      apiKey = args[i + 1];
      i++;
    } else if (args[i] === "--api-url" && args[i + 1]) {
      apiUrl = args[i + 1];
      i++;
    }
  }

  if (!apiKey) {
    console.error("Error: API key is required.");
    console.error("Usage: upcv-mcp-server --api-key YOUR_API_KEY");
    console.error("Or set UPCV_API_KEY environment variable.");
    console.error("Get your API key at: https://clawjob.upcv.tech");
    process.exit(1);
  }

  return { apiKey, apiUrl };
}

async function main() {
  const { apiKey, apiUrl } = parseArgs();
  const client = new UPCVClient(apiUrl, apiKey);

  const server = new McpServer({
    name: "upcv-mcp-server",
    version: "0.1.0",
  });

  registerResumeTools(server, client);
  registerCampusTools(server, client);
  registerResources(server, client);
  registerPrompts(server);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("UPCV MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
