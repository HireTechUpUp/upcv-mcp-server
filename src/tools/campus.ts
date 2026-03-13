import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { UPCVClient } from "../client/upcv-client.js";

export function registerCampusTools(server: McpServer, client: UPCVClient) {
  // campus.searchRecruitments — 搜索校招项目
  server.registerTool(
    "campus.searchRecruitments",
    {
      title: "搜索校招",
      description: "搜索校招项目，支持按关键词、城市、专业、行业、公司类型等筛选",
      inputSchema: {
        search: z.string().optional().describe("关键词搜索（项目名/公司名）"),
        entryType: z.enum(["CAMPUS", "INTERNSHIP"]).optional().describe("校招类型"),
        batchType: z.enum(["SPRING", "SUMMER", "AUTUMN", "WINTER"]).optional().describe("批次"),
        batchYear: z.number().optional().describe("年份，如 2026"),
        cityIds: z.string().optional().describe("城市 ID 列表，逗号分隔"),
        majorCategory: z.string().optional().describe("专业大类代码（如 0809）"),
        majorId: z.string().optional().describe("具体专业 ID"),
        degreeId: z.string().optional().describe("学历要求 ID"),
        industryId: z.string().optional().describe("行业 ID"),
        companyType: z.string().optional().describe("公司类型：STATE_OWNED / FOREIGN / PRIVATE 等"),
        category: z.string().optional().describe("招聘类别：ENTERPRISE / PUBLIC_INSTITUTION"),
        sortBy: z.enum(["newest", "deadline"]).optional().describe("排序方式，默认 newest"),
        page: z.number().optional().describe("页码，默认 1"),
        limit: z.number().optional().describe("每页数量，默认 12，最大 100"),
      },
    },
    async (params) => {
      const result = await client.get<Record<string, unknown>>("/api/open/campus/recruitments", params as Record<string, unknown>);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // campus.getRecruitment — 获取校招详情
  server.registerTool(
    "campus.getRecruitment",
    {
      title: "校招详情",
      description: "获取校招项目详情，包含公告内容、报名要求、薪资描述以及关联岗位列表",
      inputSchema: {
        id: z.string().describe("校招项目 ID"),
      },
    },
    async ({ id }) => {
      const result = await client.get<Record<string, unknown>>(`/api/open/campus/recruitments/${id}`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // campus.recommend — 校招推荐
  server.registerTool(
    "campus.recommend",
    {
      title: "校招推荐",
      description: "获取校招推荐，按最新发布或截止时间排序。可筛选最近 24 小时发布或 7 天内截止的校招。",
      inputSchema: {
        sortBy: z.enum(["newest", "deadline"]).optional().describe("排序方式，默认 newest"),
        entryType: z.enum(["CAMPUS", "INTERNSHIP"]).optional().describe("校招类型"),
        cityIds: z.string().optional().describe("城市 ID 列表，逗号分隔"),
        industryId: z.string().optional().describe("行业 ID"),
        companyType: z.string().optional().describe("公司类型"),
        category: z.string().optional().describe("招聘类别"),
        freshOnly: z.boolean().optional().describe("仅最近 24 小时发布"),
        expiringOnly: z.boolean().optional().describe("仅 7 天内截止"),
        page: z.number().optional().describe("页码，默认 1"),
        limit: z.number().optional().describe("每页数量，默认 12，最大 100"),
      },
    },
    async (params) => {
      const result = await client.get<Record<string, unknown>>("/api/open/campus/recommend", params as Record<string, unknown>);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // campus.searchJobs — 搜索岗位
  server.registerTool(
    "campus.searchJobs",
    {
      title: "搜索岗位",
      description: "搜索校招岗位，支持按关键词、岗位类型、工作模式、城市、行业等筛选",
      inputSchema: {
        search: z.string().optional().describe("关键词搜索（岗位名/公司名）"),
        jobType: z.enum(["CAMPUS", "INTERNSHIP"]).optional().describe("岗位类型"),
        workMode: z.enum(["ON_SITE", "REMOTE", "HYBRID"]).optional().describe("工作模式"),
        companyId: z.string().optional().describe("公司 ID"),
        recruitmentId: z.string().optional().describe("关联校招项目 ID"),
        cityIds: z.string().optional().describe("城市 ID 列表，逗号分隔"),
        industryId: z.string().optional().describe("行业 ID"),
        functionIds: z.string().optional().describe("职能 ID 列表，逗号分隔"),
        degreeId: z.string().optional().describe("学历要求 ID"),
        sortBy: z.enum(["newest"]).optional().describe("排序方式，默认 newest"),
        page: z.number().optional().describe("页码，默认 1"),
        limit: z.number().optional().describe("每页数量，默认 12，最大 100"),
      },
    },
    async (params) => {
      const result = await client.get<Record<string, unknown>>("/api/open/campus/jobs", params as Record<string, unknown>);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // campus.getJob — 获取岗位详情
  server.registerTool(
    "campus.getJob",
    {
      title: "岗位详情",
      description: "获取岗位详情，包含岗位描述、要求、薪资、关联校招项目和同公司相关岗位",
      inputSchema: {
        id: z.string().describe("岗位 ID"),
      },
    },
    async ({ id }) => {
      const result = await client.get<Record<string, unknown>>(`/api/open/campus/jobs/${id}`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
