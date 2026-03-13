// UPCV Resume Data Schema 参考文档
// 大模型在创建/更新简历时参考此结构

export const RESUME_SCHEMA_REFERENCE = `
# UPCV 简历数据结构参考

## 内容格式化规则

简历中的 summary、content 等描述性字段支持基本 HTML 标签，用于简单的格式化：

**支持的 HTML 标签：**
- \`<p>\` - 段落
- \`<ul><li>\` - 无序列表（推荐用于工作职责、项目成果）
- \`<ol><li>\` - 有序列表
- \`<strong>\` 或 \`<b>\` - 加粗（强调关键成果）
- \`<em>\` 或 \`<i>\` - 斜体
- \`<br>\` - 换行

**格式化建议：**
- 工作经历、项目经历的 summary 字段推荐使用 \`<ul><li>\` 列表格式
- 关键数据和成果用 \`<strong>\` 加粗突出
- 保持格式简洁，避免过度嵌套
- 纯文本 + \`\\n\` 换行符也可以，但 HTML 列表渲染效果更好

**示例：**
\`\`\`html
<ul>
<li>主导用户增长策略，月活从 <strong>5000万增长至1.2亿</strong>（增长140%）</li>
<li>建立数据指标体系，提升团队决策效率 <strong>30%</strong></li>
<li>策划运营活动，单活动新增用户峰值达 <strong>50万/天</strong></li>
</ul>
\`\`\`

## 顶层结构

\`\`\`json
{
  "basics": { ... },
  "sections": { ... },
  "metadata": { ... }
}
\`\`\`

## ID 格式

所有 item 的 id 字段使用 cuid2 格式（如 "clx1y2z3a0000abcd1234efgh"）。
新增 item 时生成新 id，修改已有 item 时保留原 id。

## URL 格式

所有 url 字段使用以下格式：
\`\`\`json
{ "href": "https://example.com", "label": "链接文字" }
\`\`\`
如果没有链接，使用：\`{ "href": "", "label": "" }\`

## basics - 基本信息

\`\`\`json
{
  "name": "张明",
  "headline": "前端工程师",
  "email": "zhangming@example.com",
  "phone": "138-0000-0000",
  "location": "北京",
  "url": { "href": "https://zhangming.dev", "label": "个人网站" },
  "customFields": [],
  "picture": {
    "url": "",
    "size": 64,
    "aspectRatio": 1,
    "borderRadius": 0,
    "effects": { "hidden": false, "border": false, "grayscale": false }
  }
}
\`\`\`

## sections - 各板块

每个 section 共享基础字段：
\`\`\`json
{
  "id": "section标识",
  "name": "板块名称",
  "columns": 1,
  "separateLinks": true,
  "visible": true,
  "items": [ ... ]
}
\`\`\`

### summary - 个人总结

\`\`\`json
{
  "id": "summary",
  "name": "个人总结",
  "content": "5年前端开发经验，擅长 React 和 TypeScript...",
  "columns": 1,
  "separateLinks": true,
  "visible": true
}
\`\`\`
content 字段为纯文本或 Markdown。

### experience - 工作经历

\`\`\`json
{
  "id": "experience",
  "name": "工作经历",
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "company": "字节跳动",
      "position": "高级前端工程师",
      "location": "北京",
      "date": "2021.03 - 至今",
      "summary": "<ul><li>负责抖音电商前端架构</li><li>主导微前端架构升级，提升 <strong>30%</strong> 加载速度</li><li>带领 <strong>5人团队</strong> 完成核心模块重构</li></ul>",
      "url": { "href": "", "label": "" }
    }
  ],
  "columns": 1,
  "separateLinks": true,
  "visible": true
}
\`\`\`
summary 字段推荐使用 HTML 列表格式，关键数据用 \`<strong>\` 加粗。

### education - 教育经历

\`\`\`json
{
  "id": "education",
  "name": "教育经历",
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "institution": "北京大学",
      "studyType": "本科",
      "area": "计算机科学与技术",
      "score": "GPA 3.8/4.0",
      "date": "2015.09 - 2019.06",
      "summary": "",
      "url": { "href": "", "label": "" }
    }
  ],
  "columns": 1,
  "separateLinks": true,
  "visible": true
}
\`\`\`

### skills - 技能

\`\`\`json
{
  "id": "skills",
  "name": "技能",
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "前端开发",
      "description": "精通",
      "level": 5,
      "keywords": ["React", "TypeScript", "Vue", "Next.js"]
    }
  ],
  "columns": 1,
  "separateLinks": true,
  "visible": true
}
\`\`\`
level: 0-5（0 表示隐藏等级指示器）

### projects - 项目经历

\`\`\`json
{
  "id": "projects",
  "name": "项目经历",
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "电商平台重构",
      "description": "微前端架构升级",
      "date": "2023.01 - 2023.06",
      "summary": "<ul><li>主导电商平台从单体应用迁移到微前端架构</li><li>使用 qiankun 实现子应用拆分</li><li>页面加载速度提升 <strong>40%</strong></li></ul>",
      "keywords": ["React", "qiankun", "微前端"],
      "url": { "href": "https://github.com/example", "label": "GitHub" }
    }
  ],
  "columns": 1,
  "separateLinks": true,
  "visible": true
}
\`\`\`

### awards - 荣誉奖项

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "title": "优秀员工",
      "awarder": "字节跳动",
      "date": "2023",
      "summary": "",
      "url": { "href": "", "label": "" }
    }
  ]
}
\`\`\`

### certifications - 证书

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "AWS Solutions Architect",
      "issuer": "Amazon Web Services",
      "date": "2023.03",
      "summary": "",
      "url": { "href": "", "label": "" }
    }
  ]
}
\`\`\`

### languages - 语言

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "英语",
      "description": "流利",
      "level": 4
    }
  ]
}
\`\`\`

### interests - 兴趣爱好

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "开源",
      "keywords": ["GitHub", "技术社区"]
    }
  ]
}
\`\`\`

### profiles - 社交主页

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "network": "GitHub",
      "username": "zhangming",
      "icon": "github",
      "url": { "href": "https://github.com/zhangming", "label": "" }
    }
  ]
}
\`\`\`
icon 使用 simpleicons.org 的 slug，如 "github"、"linkedin"

### volunteer - 志愿者经历

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "organization": "开源社区",
      "position": "核心贡献者",
      "location": "远程",
      "date": "2022 - 至今",
      "summary": "参与开源项目维护",
      "url": { "href": "", "label": "" }
    }
  ]
}
\`\`\`

### publications - 出版物

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "论文标题",
      "publisher": "IEEE",
      "date": "2023",
      "summary": "",
      "url": { "href": "", "label": "" }
    }
  ]
}
\`\`\`

### references - 推荐信

\`\`\`json
{
  "items": [
    {
      "id": "cuid2格式ID",
      "visible": true,
      "name": "李经理",
      "description": "字节跳动 技术总监",
      "summary": "推荐评语...",
      "url": { "href": "", "label": "" }
    }
  ]
}
\`\`\`

### custom - 自定义板块

\`\`\`json
{
  "custom": {
    "自定义板块cuid2ID": {
      "id": "自定义板块cuid2ID",
      "name": "自定义板块名称",
      "columns": 1,
      "separateLinks": true,
      "visible": true,
      "items": [
        {
          "id": "cuid2格式ID",
          "visible": true,
          "name": "标题",
          "description": "描述",
          "date": "时间",
          "location": "地点",
          "summary": "详情",
          "keywords": [],
          "url": { "href": "", "label": "" }
        }
      ]
    }
  }
}
\`\`\`

## metadata - 元数据（通常不需要修改）

\`\`\`json
{
  "template": "elite",
  "layout": [[["profiles","summary","education","experience","projects","volunteer","references"],["languages","skills","interests","certifications","awards","publications"]]],
  "css": { "value": "", "visible": false },
  "page": { "margin": 28, "format": "a4", "options": { "breakLine": true, "pageNumbers": true } },
  "theme": { "background": "#fffefe", "text": "#242424", "primary": "#2563eb" },
  "typography": {
    "font": { "family": "Noto Sans SC", "subset": "chinese-simplified", "variants": ["regular"], "size": 13 },
    "lineHeight": 1.3,
    "hideIcons": false,
    "underlineLinks": false
  },
  "notes": ""
}
\`\`\`

## 工具使用指南

使用细粒度工具操作简历内容，**不要尝试一次性传入完整 data 对象**：

| 操作 | 工具 | 示例 |
|------|------|------|
| 更新姓名、邮箱等 | \`resume.updateBasics\` | 只传 name、email 等要改的字段 |
| 写个人总结 | \`resume.updateSection\` | section="summary", content="..." |
| 从零创建某个板块 | \`resume.updateSection\` | section="experience", items=[...] |
| 添加一条经历 | \`resume.updateSectionItem\` | 不传 itemId = 新增 |
| 修改某条经历 | \`resume.updateSectionItem\` | 传 itemId + 要改的字段 |
| 删除某条经历 | \`resume.deleteSectionItem\` | 传 itemId |
| 修改样式主题 | \`resume.updateMetadata\` | 只传要改的 metadata 字段 |

**items 中 id、visible、url 会自动填充，无需手动传入。**

## 简历写作建议

- 用动词开头：主导、开发、优化、提升、管理
- 量化成果："提升30%性能"、"管理8人团队"、"服务100万用户"
- 针对目标岗位调整内容重点
- 保持1-2页，简洁有力
- 不要使用第一人称（"我"）

## 常见板块顺序

职场人士：个人总结 → 工作经历 → 项目经历 → 技能 → 教育经历
应届生：教育经历 → 项目经历 → 实习经历 → 技能 → 荣誉奖项
`;
