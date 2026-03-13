import { z } from "zod";
import { createId } from "@paralleldrive/cuid2";
import deepmerge from "deepmerge";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { UPCVClient } from "../client/upcv-client.js";

// ─── 类型 & 辅助 ──────────────────────────────────────────

interface ResumeResponse {
  id: string;
  title: string;
  data: ResumeData;
  [key: string]: unknown;
}

interface ResumeData {
  basics: Record<string, unknown>;
  sections: Record<string, SectionData>;
  metadata: Record<string, unknown>;
}

interface SectionData {
  id: string;
  name: string;
  items?: Array<Record<string, unknown>>;
  content?: string;
  columns?: number;
  separateLinks?: boolean;
  visible?: boolean;
  [key: string]: unknown;
}

/** 获取简历并返回 data 部分 */
async function getResumeData(client: UPCVClient, id: string) {
  const resume = await client.get<ResumeResponse>(`/api/open/resumes/${id}`);
  return { resume, data: resume.data };
}

/** 提交修改后的 data */
async function patchResumeData(client: UPCVClient, id: string, data: ResumeData) {
  return await client.patch<ResumeResponse>(`/api/open/resumes/${id}`, { data });
}

/** 查找 section（标准 section 或 custom section） */
function findSection(data: ResumeData, sectionKey: string): SectionData | null {
  if (sectionKey in data.sections) {
    return data.sections[sectionKey];
  }
  // 检查 custom sections
  const custom = data.sections.custom as Record<string, SectionData> | undefined;
  if (custom && sectionKey in custom) {
    return custom[sectionKey];
  }
  return null;
}

/** 将修改后的 section 写回 data */
function setSection(data: ResumeData, sectionKey: string, section: SectionData): void {
  if (sectionKey in data.sections) {
    data.sections[sectionKey] = section;
    return;
  }
  const custom = data.sections.custom as Record<string, SectionData> | undefined;
  if (custom && sectionKey in custom) {
    custom[sectionKey] = section;
  }
}

/** 各 section item 的默认值，用于补全缺失字段 */
const SECTION_DEFAULTS: Record<string, Record<string, unknown>> = {
  experience: { company: "", position: "", location: "", date: "", summary: "" },
  education: { institution: "", studyType: "", area: "", score: "", date: "", summary: "" },
  projects: { name: "", description: "", date: "", summary: "", keywords: [] },
  skills: { name: "", description: "", level: 1, keywords: [] },
  awards: { title: "", awarder: "", date: "", summary: "" },
  certifications: { name: "", issuer: "", date: "", summary: "" },
  volunteer: { organization: "", position: "", location: "", date: "", summary: "" },
  languages: { name: "", description: "", level: 1 },
  interests: { name: "", keywords: [] },
  profiles: { network: "", username: "", icon: "" },
  publications: { name: "", publisher: "", date: "", summary: "" },
  references: { name: "", description: "", summary: "" },
  custom: { name: "", description: "", date: "", location: "", summary: "", keywords: [] },
};

/** 为 item 补全 id/visible/url 等结构字段 */
function fillItemDefaults(item: Record<string, unknown>, sectionKey: string): Record<string, unknown> {
  const defaults = SECTION_DEFAULTS[sectionKey] ?? {};
  return {
    ...defaults,
    ...item,
    id: item.id ?? createId(),
    visible: item.visible ?? true,
    url: item.url ?? { href: "", label: "" },
  };
}

// deepmerge 选项：数组直接替换而非合并
const mergeOptions: deepmerge.Options = {
  arrayMerge: (_target, source) => source,
};

// ─── Section Key 枚举 ─────────────────────────────────────

const SECTION_KEYS = [
  "summary", "experience", "education", "skills", "projects",
  "certifications", "awards", "languages", "interests",
  "volunteer", "profiles", "publications", "references",
] as const;

const ITEM_SECTION_KEYS = [
  "experience", "education", "skills", "projects",
  "certifications", "awards", "languages", "interests",
  "volunteer", "profiles", "publications", "references",
] as const;

// ─── 注册工具 ──────────────────────────────────────────────

export function registerResumeTools(server: McpServer, client: UPCVClient) {

  // ── resume.list ──
  server.registerTool(
    "resume.list",
    {
      title: "列出简历",
      description: "列出用户的所有简历，返回简历 ID、标题、更新时间等基本信息",
      inputSchema: {},
    },
    async () => {
      const resumes = await client.get<Array<Record<string, unknown>>>("/api/open/resumes");
      return {
        content: [{ type: "text" as const, text: JSON.stringify(resumes, null, 2) }],
      };
    }
  );

  // ── resume.get ──
  server.registerTool(
    "resume.get",
    {
      title: "获取简历详情",
      description: "获取单个简历的完整详情，包含简历数据（basics、sections、metadata 等）",
      inputSchema: {
        id: z.string().describe("简历 ID"),
      },
    },
    async ({ id }) => {
      const resume = await client.get<Record<string, unknown>>(`/api/open/resumes/${id}`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(resume, null, 2) }],
      };
    }
  );

  // ── resume.create ──
  server.registerTool(
    "resume.create",
    {
      title: "创建简历",
      description: "创建一份新简历。可指定标题和模板。创建后使用细粒度工具填充内容。",
      inputSchema: {
        title: z.string().describe("简历标题"),
        slug: z.string().optional().describe("URL 标识符（自动 kebab-case）"),
        visibility: z.enum(["public", "private"]).optional().describe("可见性，默认 private"),
        template: z.string().optional().describe("模板名称（如 elite、modern、classic），使用 template.list 查看可用模板"),
      },
    },
    async ({ title, slug, visibility, template }) => {
      const body: Record<string, unknown> = { title };
      if (slug) body.slug = slug;
      if (visibility) body.visibility = visibility;
      if (template) body.template = template;
      const resume = await client.post<Record<string, unknown>>("/api/open/resumes", body);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(resume, null, 2) }],
      };
    }
  );

  // ── resume.update — 仅更新元信息（标题/slug/可见性） ──
  server.registerTool(
    "resume.update",
    {
      title: "更新简历元信息",
      description: `更新简历的标题、slug、可见性等元信息。

注意：要修改简历内容请使用以下细粒度工具：
- resume.updateBasics — 更新基本信息（姓名、邮箱等）
- resume.updateSection — 替换整个板块内容
- resume.updateSectionItem — 更新或新增单个条目
- resume.deleteSectionItem — 删除单个条目
- resume.updateMetadata — 更新样式配置`,
      inputSchema: {
        id: z.string().describe("简历 ID"),
        title: z.string().optional().describe("更新标题"),
        slug: z.string().optional().describe("更新 slug"),
        visibility: z.enum(["public", "private"]).optional().describe("更新可见性"),
      },
    },
    async ({ id, title, slug, visibility }) => {
      const body: Record<string, unknown> = {};
      if (title !== undefined) body.title = title;
      if (slug !== undefined) body.slug = slug;
      if (visibility !== undefined) body.visibility = visibility;
      const resume = await client.patch<Record<string, unknown>>(`/api/open/resumes/${id}`, body);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(resume, null, 2) }],
      };
    }
  );

  // ── resume.updateBasics — 部分更新基本信息 ──
  server.registerTool(
    "resume.updateBasics",
    {
      title: "更新基本信息",
      description: "更新简历的基本信息（姓名、求职意向、邮箱、电话、所在城市等）。只需传要更新的字段，未传的字段保持不变。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
        name: z.string().optional().describe("姓名"),
        headline: z.string().optional().describe("求职意向/职位头衔"),
        email: z.string().optional().describe("邮箱"),
        phone: z.string().optional().describe("电话"),
        location: z.string().optional().describe("所在城市"),
        url: z.object({
          href: z.string(),
          label: z.string(),
        }).optional().describe("个人网站链接"),
      },
    },
    async ({ id, ...basics }) => {
      const { data } = await getResumeData(client, id);

      // 只合并传入的非 undefined 字段
      const updates: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(basics)) {
        if (value !== undefined) updates[key] = value;
      }

      data.basics = { ...data.basics, ...updates };

      const result = await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: "基本信息更新成功", basics: result.data?.basics ?? data.basics }, null, 2) }],
      };
    }
  );

  // ── resume.updateSection — 替换整个 section ──
  server.registerTool(
    "resume.updateSection",
    {
      title: "更新简历板块",
      description: `替换简历中某个板块的全部内容。适用于从零创建板块或批量替换所有条目。

- 对于 summary 板块：传 content 字段（HTML 文本）
- 对于其他板块：传 items 数组，每个 item 只需提供有值的字段，id 会自动生成
- 可选传 name 修改板块名称、visible 控制板块可见性

注意：这会完全替换该板块的现有数据。如果只想修改单个条目，请使用 resume.updateSectionItem`,
      inputSchema: {
        id: z.string().describe("简历 ID"),
        section: z.enum(SECTION_KEYS).describe("板块标识，如 experience、education、skills、projects、summary 等"),
        items: z.array(z.record(z.unknown())).optional().describe("条目数组（summary 板块不需要）。每个 item 只需提供有值的字段，id 和 visible 会自动填充"),
        content: z.string().optional().describe("仅 summary 板块使用：个人总结内容，支持 HTML 格式"),
        name: z.string().optional().describe("修改板块名称"),
        visible: z.boolean().optional().describe("板块是否可见"),
      },
    },
    async ({ id, section, items, content, name, visible }) => {
      const { data } = await getResumeData(client, id);
      const existingSection = findSection(data, section);

      if (!existingSection) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `板块 ${section} 不存在` }, null, 2) }],
        };
      }

      // 更新 section 元信息
      if (name !== undefined) existingSection.name = name;
      if (visible !== undefined) existingSection.visible = visible;

      if (section === "summary") {
        // summary 板块只有 content 字段
        if (content !== undefined) existingSection.content = content;
      } else if (items) {
        // 其他板块：替换 items，自动补全默认值
        existingSection.items = items.map(item => fillItemDefaults(item, section));
      }

      setSection(data, section, existingSection);
      const result = await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: `板块 ${section} 更新成功` }, null, 2) }],
      };
    }
  );

  // ── resume.updateSectionItem — 更新或新增单个 item ──
  server.registerTool(
    "resume.updateSectionItem",
    {
      title: "更新/新增条目",
      description: `更新简历板块中的单个条目，或新增一个条目。

- 传 itemId：更新已有条目，只需传要修改的字段
- 不传 itemId：新增条目，缺失字段自动填充默认值

适用于修改某一条工作经历的描述、添加一段新的教育经历等场景。
调用前建议先通过 resume.get 查看当前内容和 item ID。`,
      inputSchema: {
        id: z.string().describe("简历 ID"),
        section: z.enum(ITEM_SECTION_KEYS).describe("板块标识，如 experience、education、skills 等"),
        itemId: z.string().optional().describe("要更新的条目 ID。不传则新增条目"),
        item: z.record(z.unknown()).describe("条目数据。更新时只传要修改的字段；新增时传所有需要的字段"),
      },
    },
    async ({ id, section, itemId, item }) => {
      const { data } = await getResumeData(client, id);
      const sectionData = findSection(data, section);

      if (!sectionData || !Array.isArray(sectionData.items)) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `板块 ${section} 不存在或不包含 items` }, null, 2) }],
        };
      }

      if (itemId) {
        // 更新已有 item
        const itemIndex = sectionData.items.findIndex(i => i.id === itemId);
        if (itemIndex === -1) {
          return {
            content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `未找到 ID 为 ${itemId} 的条目` }, null, 2) }],
          };
        }
        sectionData.items[itemIndex] = deepmerge(
          sectionData.items[itemIndex],
          item,
          mergeOptions,
        );
      } else {
        // 新增 item
        const newItem = fillItemDefaults(item, section);
        sectionData.items.push(newItem);
      }

      setSection(data, section, sectionData);
      const result = await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({
          success: true,
          message: itemId ? `条目 ${itemId} 更新成功` : `新条目已添加到 ${section}`,
        }, null, 2) }],
      };
    }
  );

  // ── resume.deleteSectionItem — 删除单个 item ──
  server.registerTool(
    "resume.deleteSectionItem",
    {
      title: "删除条目",
      description: "删除简历板块中的单个条目。调用前需通过 resume.get 获取条目的 ID。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
        section: z.enum(ITEM_SECTION_KEYS).describe("板块标识"),
        itemId: z.string().describe("要删除的条目 ID"),
      },
    },
    async ({ id, section, itemId }) => {
      const { data } = await getResumeData(client, id);
      const sectionData = findSection(data, section);

      if (!sectionData || !Array.isArray(sectionData.items)) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `板块 ${section} 不存在或不包含 items` }, null, 2) }],
        };
      }

      const itemIndex = sectionData.items.findIndex(i => i.id === itemId);
      if (itemIndex === -1) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `未找到 ID 为 ${itemId} 的条目` }, null, 2) }],
        };
      }

      sectionData.items = sectionData.items.filter(i => i.id !== itemId);
      setSection(data, section, sectionData);

      await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: `已从 ${section} 删除条目 ${itemId}` }, null, 2) }],
      };
    }
  );

  // ── resume.updateMetadata — 部分更新样式配置 ──
  server.registerTool(
    "resume.updateMetadata",
    {
      title: "更新样式配置",
      description: "更新简历的样式配置。可更新：template（模板名称，如 elite、modern、classic）、theme（主题颜色）、typography（字体）、page（页边距、纸张格式）等。只需传要更新的字段。使用 template.list 查看可用模板。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
        metadata: z.record(z.unknown()).describe("要更新的样式配置字段，如 theme、typography、page 等"),
      },
    },
    async ({ id, metadata }) => {
      const { data } = await getResumeData(client, id);

      data.metadata = { ...data.metadata, ...metadata };

      await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: "样式配置更新成功" }, null, 2) }],
      };
    }
  );

  // ── section.create — 创建自定义板块 ──
  server.registerTool(
    "section.create",
    {
      title: "创建自定义板块",
      description: "创建一个自定义板块并自动添加到简历布局中。适用于添加「自我评价」「获奖情况」等非预设板块。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
        name: z.string().describe("板块名称，如「自我评价」「获奖情况」"),
        items: z.array(z.record(z.unknown())).optional().describe("初始条目数据（可选）。每个 item 可包含 name、description、date、location、summary、keywords 等字段"),
      },
    },
    async ({ id, name, items }) => {
      const { data } = await getResumeData(client, id);

      const customId = createId();
      const sectionKey = `custom.${customId}`;

      // 创建自定义板块
      const customSection: SectionData = {
        id: customId,
        name,
        columns: 1,
        separateLinks: true,
        visible: true,
        items: (items ?? []).map(item => fillItemDefaults(item, "custom")),
      };

      // 写入 sections.custom
      const custom = (data.sections.custom ?? {}) as Record<string, SectionData>;
      custom[customId] = customSection;
      data.sections.custom = custom as unknown as SectionData;

      // 添加到 layout 第一页第一列末尾
      const layout = data.metadata.layout as string[][][];
      if (layout.length > 0 && layout[0].length > 0) {
        layout[0][0].push(sectionKey);
      }
      data.metadata.layout = layout as unknown as Record<string, unknown>;

      await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: `自定义板块「${name}」已创建`, sectionKey }, null, 2) }],
      };
    }
  );

  // ── section.delete — 删除自定义板块 ──
  server.registerTool(
    "section.delete",
    {
      title: "删除自定义板块",
      description: "删除一个自定义板块，同时从布局中移除。只能删除自定义板块（custom.xxx），预设板块不能删除。调用前用 resume.get 查看自定义板块的 key。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
        sectionKey: z.string().describe("自定义板块 key，格式为 custom.xxx（如 custom.clxxxxx）"),
      },
    },
    async ({ id, sectionKey }) => {
      if (!sectionKey.startsWith("custom.")) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: "只能删除自定义板块，预设板块请用 resume.updateSection 设置 visible: false 来隐藏" }, null, 2) }],
        };
      }

      const customId = sectionKey.replace("custom.", "");
      const { data } = await getResumeData(client, id);

      const custom = (data.sections.custom ?? {}) as Record<string, SectionData>;
      if (!(customId in custom)) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `自定义板块 ${sectionKey} 不存在` }, null, 2) }],
        };
      }

      const moduleName = custom[customId].name;

      // 从 sections.custom 中删除
      delete custom[customId];
      data.sections.custom = custom as unknown as SectionData;

      // 从 layout 中移除所有引用
      const layout = data.metadata.layout as string[][][];
      data.metadata.layout = layout.map(page =>
        page.map(column => column.filter(key => key !== sectionKey))
      ) as unknown as Record<string, unknown>;

      await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: `自定义板块「${moduleName}」已删除` }, null, 2) }],
      };
    }
  );

  // ── resume.reorderLayout — 调整板块顺序 ──
  server.registerTool(
    "resume.reorderLayout",
    {
      title: "调整板块顺序",
      description: `调整简历中各板块的显示顺序。layout 是三维数组：[页面][列][板块key]。
每个页面有 2 列：第一列是主内容区，第二列是侧边栏。空列用空数组 []。

示例 — 典型的单页布局：
[[["summary","experience","projects","education"], ["skills","languages","certifications"]]]

调用前用 resume.get 查看当前 layout 和所有可用的 section key。`,
      inputSchema: {
        id: z.string().describe("简历 ID"),
        layout: z.array(z.array(z.array(z.string()))).describe("新的 layout 数组，格式：[页面][列][板块key]，每页必须有 2 列"),
      },
    },
    async ({ id, layout }) => {
      // 验证每页必须有 2 列
      for (let i = 0; i < layout.length; i++) {
        if (layout[i].length !== 2) {
          return {
            content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `第 ${i + 1} 页必须有 2 列（主内容区 + 侧边栏），当前 ${layout[i].length} 列。空列请用 []` }, null, 2) }],
          };
        }
      }

      const { data } = await getResumeData(client, id);

      // 校验所有 key 是否存在于 sections 中
      const sectionKeys = new Set(Object.keys(data.sections));
      const custom = data.sections.custom as Record<string, unknown> | undefined;
      if (custom) {
        for (const key of Object.keys(custom)) {
          sectionKeys.add(`custom.${key}`);
        }
      }

      const layoutKeys = layout.flat(2);
      const invalidKeys = layoutKeys.filter(key => !sectionKeys.has(key));
      if (invalidKeys.length > 0) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `以下板块不存在：${invalidKeys.join(", ")}。请用 resume.get 查看可用的 section key` }, null, 2) }],
        };
      }

      data.metadata.layout = layout as unknown as Record<string, unknown>;

      await patchResumeData(client, id, data);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: "板块顺序已更新" }, null, 2) }],
      };
    }
  );

  // ── template.list ──
  server.registerTool(
    "template.list",
    {
      title: "模板列表",
      description: "获取可用的简历模板列表，包含模板名称和预览图等信息",
      inputSchema: {},
    },
    async () => {
      const templates = await client.get<Array<Record<string, unknown>>>("/api/open/templates");
      return {
        content: [{ type: "text" as const, text: JSON.stringify(templates, null, 2) }],
      };
    }
  );

  // ── resume.delete — 删除简历 ──
  server.registerTool(
    "resume.delete",
    {
      title: "删除简历",
      description: "永久删除一份简历。此操作不可撤销，请确认用户意图后再调用。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
      },
    },
    async ({ id }) => {
      await client.delete(`/api/open/resumes/${id}`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, message: "简历已删除" }, null, 2) }],
      };
    }
  );

  // ── resume.print — 导出简历 PDF ──
  server.registerTool(
    "resume.print",
    {
      title: "导出 PDF",
      description: "生成简历的 PDF 文件并返回下载链接。",
      inputSchema: {
        id: z.string().describe("简历 ID"),
      },
    },
    async ({ id }) => {
      const url = await client.get<string>(`/api/open/resumes/${id}/print`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ success: true, url, message: `PDF 已生成，下载链接：${url}` }, null, 2) }],
      };
    }
  );
}
