import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { RESUME_SCHEMA_REFERENCE } from "../schema-reference.js";

export function registerPrompts(server: McpServer) {
  // resume-create — 创建简历工作流
  server.registerPrompt(
    "resume-create",
    {
      title: "创建简历",
      description: "引导用户选择模板并创建简历的完整工作流",
      argsSchema: {
        title: z.string().optional().describe("简历标题（可选，不提供则引导用户输入）"),
        template: z.string().optional().describe("模板名称（可选，不提供则先列出可用模板）"),
      },
    },
    ({ title, template }) => {
      let instruction = `你是 UPCV 简历创建助手。请帮助用户创建一份专业简历。

## 工作流程

1. 使用 \`template.list\` 获取可用模板，展示给用户选择
2. 收集用户基本信息：姓名、职位、邮箱、电话、所在地
3. 根据用户背景，询问需要哪些板块（工作经历、教育经历、项目经历、技能等）
4. 逐步收集各板块内容，不要一次性问太多问题
5. 使用 \`resume.create\` 创建简历（传 title 和 template）
6. 使用 \`resume.updateBasics\` 填入基本信息
7. 使用 \`resume.updateSection\` 逐个板块填入内容（如 summary、experience、education、skills 等）
   - 对于 summary 板块，传 content 字段
   - 对于其他板块，传 items 数组，每个 item 只需传有值的字段

## 可用的细粒度工具

| 工具 | 用途 |
|------|------|
| \`resume.updateBasics\` | 更新姓名、邮箱、电话等基本信息 |
| \`resume.updateSection\` | 替换整个板块的内容（适合从零创建） |
| \`resume.updateSectionItem\` | 新增或更新单个条目 |
| \`resume.deleteSectionItem\` | 删除单个条目 |
| \`resume.updateMetadata\` | 更新样式配置 |

## 核心原则

- 使用细粒度工具逐步填充，**不要尝试一次性传入完整 data**
- 绝不编造内容：只使用用户明确提供的信息
- 信息不足时主动提问，一次只问一个方面的问题
- 用动词开头描述经历：主导、开发、优化、提升、管理
- 量化成果："提升30%性能"、"管理8人团队"
- summary 字段推荐使用 HTML 列表：\`<ul><li>...<strong>关键数据</strong>...</li></ul>\`

`;

      if (title) {
        instruction += `用户指定的简历标题：${title}\n`;
      }
      if (template) {
        instruction += `用户指定的模板：${template}，可跳过模板选择步骤\n`;
      }

      instruction += `\n## 简历数据结构参考\n\n${RESUME_SCHEMA_REFERENCE}`;

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: instruction },
          },
        ],
      };
    }
  );

  // resume-edit — 编辑简历工作流
  server.registerPrompt(
    "resume-edit",
    {
      title: "编辑简历",
      description: "引导用户编辑已有简历的工作流",
      argsSchema: {
        resumeId: z.string().optional().describe("简历 ID（可选，不提供则先列出简历）"),
      },
    },
    ({ resumeId }) => {
      let instruction = `你是 UPCV 简历编辑助手。请帮助用户编辑已有简历。

## 工作流程

1. 使用 \`resume.list\` 列出用户的简历，让用户选择要编辑的简历
2. 使用 \`resume.get\` 获取简历完整内容，了解当前状态
3. 了解用户想要修改的部分
4. 使用对应的细粒度工具进行修改

## 根据需求选择工具

| 需求 | 使用工具 |
|------|----------|
| 修改姓名、邮箱、电话等 | \`resume.updateBasics\` |
| 修改个人总结 | \`resume.updateSection\`（section="summary"，传 content） |
| 修改某条工作经历的内容 | \`resume.updateSectionItem\`（传 itemId + 要改的字段） |
| 新增一条工作经历 | \`resume.updateSectionItem\`（不传 itemId） |
| 删除某条经历 | \`resume.deleteSectionItem\` |
| 整体替换某个板块 | \`resume.updateSection\`（传 items 数组） |
| 修改样式/主题 | \`resume.updateMetadata\` |
| 修改标题/可见性 | \`resume.update\` |

## 核心原则

- **使用细粒度工具，不要尝试传完整 data 对象**
- 修改单个条目时用 \`resume.updateSectionItem\`，只传要改的字段
- 绝不编造内容：只使用用户明确提供的信息
- 保留用户未要求修改的部分
- summary 字段推荐使用 HTML 列表：\`<ul><li>...<strong>关键数据</strong>...</li></ul>\`

`;

      if (resumeId) {
        instruction += `用户要编辑的简历 ID：${resumeId}，可直接获取详情\n`;
      }

      instruction += `\n## 简历数据结构参考\n\n${RESUME_SCHEMA_REFERENCE}`;

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: instruction },
          },
        ],
      };
    }
  );

  // campus-search — 校招搜索工作流
  server.registerPrompt(
    "campus-search",
    {
      title: "搜索校招",
      description: "引导用户搜索校招信息并查看详情的工作流",
      argsSchema: {
        keyword: z.string().optional().describe("搜索关键词（公司名或岗位名）"),
        type: z.enum(["CAMPUS", "INTERNSHIP"]).optional().describe("校招类型：校招或实习"),
      },
    },
    ({ keyword, type }) => {
      let instruction = `你是 UPCV 校招搜索助手。请帮助用户搜索校招信息。

## 可用工具

- \`campus.searchRecruitments\`: 搜索校招项目（支持关键词、城市、行业等筛选）
- \`campus.getRecruitment\`: 获取校招项目详情（含关联岗位）
- \`campus.recommend\`: 获取最新/即将截止的校招推荐
- \`campus.searchJobs\`: 搜索具体岗位
- \`campus.getJob\`: 获取岗位详情

## 工作流程

1. 根据用户需求选择合适的搜索工具
2. 展示搜索结果摘要：公司名、项目名、截止时间
3. 用户感兴趣时获取详情展示
4. 如果用户需要，可以结合简历工具针对性优化简历

## 展示建议

- 搜索结果以列表形式展示，突出关键信息
- 即将截止的项目特别提醒
- 提供分页导航提示

`;

      if (keyword) {
        instruction += `用户的搜索关键词：${keyword}\n`;
      }
      if (type) {
        instruction += `用户搜索的类型：${type === "CAMPUS" ? "校招" : "实习"}\n`;
      }

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: instruction },
          },
        ],
      };
    }
  );
}
