import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { UPCVClient } from "../client/upcv-client.js";
import { RESUME_SCHEMA_REFERENCE } from "../schema-reference.js";

export function registerResources(server: McpServer, client: UPCVClient) {
  // upcv://resumes — 简历列表
  server.registerResource(
    "resumes",
    "upcv://resumes",
    {
      title: "简历列表",
      description: "用户的所有简历",
      mimeType: "application/json",
    },
    async (uri) => {
      const resumes = await client.get<Array<Record<string, unknown>>>("/api/open/resumes");
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(resumes, null, 2) }],
      };
    }
  );

  // upcv://resume/{id} — 简历详情
  server.registerResource(
    "resume",
    new ResourceTemplate("upcv://resume/{id}", {
      list: async () => {
        const resumes = await client.get<Array<{ id: string; title: string }>>("/api/open/resumes");
        return {
          resources: resumes.map((r) => ({
            uri: `upcv://resume/${r.id}`,
            name: r.title,
          })),
        };
      },
    }),
    {
      title: "简历详情",
      description: "获取特定简历的完整内容",
      mimeType: "application/json",
    },
    async (uri, { id }) => {
      const resume = await client.get<Record<string, unknown>>(`/api/open/resumes/${id}`);
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(resume, null, 2) }],
      };
    }
  );

  // upcv://templates — 模板列表
  server.registerResource(
    "templates",
    "upcv://templates",
    {
      title: "简历模板",
      description: "可用的简历模板列表",
      mimeType: "application/json",
    },
    async (uri) => {
      const templates = await client.get<Array<Record<string, unknown>>>("/api/open/templates");
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(templates, null, 2) }],
      };
    }
  );

  // upcv://schema — 简历数据结构参考文档
  server.registerResource(
    "schema",
    "upcv://schema",
    {
      title: "简历数据结构参考",
      description: "UPCV 简历 JSON 数据结构的完整参考文档，创建或更新简历时请参考此文档",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, text: RESUME_SCHEMA_REFERENCE }],
    })
  );
}
