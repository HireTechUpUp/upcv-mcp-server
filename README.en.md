# @upcv/mcp-server

[中文](./README.md)

A [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server for [UPCV](https://upcv.tech). Create resumes, browse templates, and search campus recruitments directly from Claude Code, OpenClaw, Cursor, Windsurf, and other MCP-compatible AI assistants.

You can also visit [upcv.tech](https://upcv.tech) for the full product experience.

## Features

- Resume management — create, view, edit, delete resumes, export PDF
- Granular editing — update fields individually, add/modify/remove items one at a time, no need to manage full JSON
- Section management — create custom sections, reorder layout
- Style configuration — switch templates, adjust theme colors, fonts, margins
- Campus recruitment search — filter by city, industry, major, company type, and more
- Job search — browse detailed job descriptions, salaries, and requirements
- Smart recommendations — discover latest or expiring campus recruitments
- Template gallery — browse and apply professional resume templates

## Installation

### Running with npx

```bash
env UPCV_API_KEY=your-api-key npx -y @upcv/mcp-server
```

### Manual Installation

```bash
npm install -g @upcv/mcp-server
```

## Getting Your API Key

1. Sign up or log in at [clawjob.upcv.tech](https://clawjob.upcv.tech)
2. Get your API Key from the homepage after logging in

## Client Configuration

### Claude Code / OpenClaw

```bash
claude mcp add upcv -- npx @upcv/mcp-server --api-key YOUR_API_KEY
```

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "upcv": {
      "command": "npx",
      "args": ["-y", "@upcv/mcp-server"],
      "env": {
        "UPCV_API_KEY": "YOUR_API_KEY"
      }
    }
  }
}
```

### Cursor

> Requires Cursor version 0.45.6+

1. Open Cursor Settings > Features > MCP Servers
2. Click "+ Add New MCP Server"
3. Configure:
   - Name: `upcv`
   - Type: `command`
   - Command: `env UPCV_API_KEY=your-api-key npx -y @upcv/mcp-server`

On Windows: `cmd /c "set UPCV_API_KEY=your-api-key && npx -y @upcv/mcp-server"`

### Windsurf

Add to your `./codeium/windsurf/model_config.json`:

```json
{
  "mcpServers": {
    "upcv": {
      "command": "npx",
      "args": ["-y", "@upcv/mcp-server"],
      "env": {
        "UPCV_API_KEY": "YOUR_API_KEY"
      }
    }
  }
}
```

## Configuration

| Method | Variable | Description |
|--------|----------|-------------|
| CLI arg | `--api-key` | UPCV API Key (required) |
| CLI arg | `--api-url` | API endpoint (default: `https://clawjob.upcv.tech`) |
| Env var | `UPCV_API_KEY` | Alternative to `--api-key` |
| Env var | `UPCV_API_URL` | Alternative to `--api-url` |

CLI arguments take precedence over environment variables.

## Available Tools

### Resume Basics

| Tool | Description |
|------|-------------|
| `resume.list` | List all resumes |
| `resume.get` | Get full resume details |
| `resume.create` | Create a new resume with optional template |
| `resume.update` | Update resume metadata (title, slug, visibility) |
| `resume.delete` | Delete a resume |
| `resume.print` | Export as PDF and return download URL |
| `template.list` | List available templates |

### Resume Content Editing (Granular)

These tools automatically handle fetch → merge → submit internally. AI only needs to provide the changes:

| Tool | Description |
|------|-------------|
| `resume.updateBasics` | Update basic info (name, email, phone, etc.) — only send fields to change |
| `resume.updateSection` | Replace an entire section's content, or update personal summary |
| `resume.updateSectionItem` | Update or add a single item (with itemId = update, without = add) |
| `resume.deleteSectionItem` | Delete a single item |
| `resume.updateMetadata` | Update style config (template, theme, fonts, etc.) |

### Section Management

| Tool | Description |
|------|-------------|
| `section.create` | Create a custom section and add to layout |
| `section.delete` | Delete a custom section and remove from layout |
| `resume.reorderLayout` | Reorder sections in the resume layout |

### Campus Recruitment

| Tool | Description |
|------|-------------|
| `campus.searchRecruitments` | Search campus recruitment programs with filters |
| `campus.getRecruitment` | Get recruitment details and associated jobs |
| `campus.recommend` | Get latest/expiring recruitment recommendations |
| `campus.searchJobs` | Search job positions |
| `campus.getJob` | Get job details |

## Example Conversations

**Create and populate a resume:**
```
You: Help me create a frontend engineer resume
AI:  [calls resume.create → resume.updateBasics → resume.updateSection × N]
     Resume created with your info and work experience filled in.
```

**Modify a specific work experience:**
```
You: Change the title on my first job to "Senior Frontend Engineer"
AI:  [calls resume.get → resume.updateSectionItem]
     Done, title updated to "Senior Frontend Engineer".
```

**Search recruitments and tailor resume:**
```
You: Find ByteDance campus recruitment, then optimize my resume for it
AI:  [calls campus.searchRecruitments → campus.getJob
      → resume.get → resume.updateSectionItem × N]
     I've updated your resume to highlight relevant skills.
```

**Export PDF:**
```
You: Export my resume as PDF
AI:  [calls resume.print]
     PDF generated, download link: https://...
```

## Error Handling

| Status | Description |
|--------|-------------|
| 400 | Validation failed — returns field-level error details |
| 401 | API Token invalid or expired — regenerate at clawjob.upcv.tech |
| 402 | Insufficient credits — visit clawjob.upcv.tech to get more credits |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 429 | Rate limited — please try again later |

## Development

```bash
git clone https://github.com/HireTechUpUp/upcv-mcp-server.git
cd upcv-mcp-server
npm install
npm run build
```

Debug with [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector):

```bash
npx @modelcontextprotocol/inspector node dist/index.js --api-key YOUR_API_KEY
```

## Related Projects

- [UPCV](https://upcv.tech) — AI-powered resume platform

## License

MIT
