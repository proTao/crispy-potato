# AGENTS.md - 博客/论文阅读与分析工作区

本工作区用于阅读、分析博客文章和论文，并将见解发布到社交媒体。

## 工作流程

```
输入(URL/文件) → 解析 → 分析 → 输出 → 发布
```

所有中间内容以中文呈现。

## 项目级 Agent Skills（arXiv）

本仓库在 [`.cursor/skills/`](./.cursor/skills/) 下包含来自 [ultimatile/arxiv-skills](https://github.com/ultimatile/arxiv-skills) 的技能：

- **`arxiv-doc-builder`**：拉取 arXiv 论文（LaTeX / PDF），转换为结构化 Markdown（依赖 `uv`、`pandoc` 等，详见该目录 `SKILL.md`）。
- **`arxiv-lookup`**：通过 arXiv API 查 DOI、按标题/关键词检索 arXiv ID（依赖 `uv` 与 `arxiv` 包，详见该目录 `SKILL.md`）。

## 标签系统

标签索引文件为 `.data/tags.yaml`。可在分析文章的 frontmatter 中维护标签字段，并与该索引保持一致，便于按主题检索。

## 目录结构

```
.
├── .cursor/
│   └── skills/               # 项目级 Agent Skills（arXiv 等）
│       ├── arxiv-doc-builder/
│       └── arxiv-lookup/
├── input/                    # 原始输入文章/论文
│   ├── urls/                 # 待处理的 URL 列表
│   └── rss/                  # RSS 拉取的文章
├── analysis/                 # 分析结果
│   └── [文章名]/             # 每篇文章的分析
├── output/                   # 可发布的最终内容
│   ├── short/                # 短内容 (X/微信)
│   │   └── [日期]-*.md
│   └── long/                 # 长内容 (小红书)
│       └── [文章名]/
├── templates/                # 模板
│   └── prompts/              # Prompt 模板
├── scripts/                  # 脚本
│   └── rss-fetcher/         # RSS 拉取脚本
├── .data/                    # 数据存储
│   ├── tags.yaml             # 标签索引
│   └── rss-state.json        # RSS 拉取状态
├── AGENTS.md                 # 本文件
└── README.md                 # 工作区概述
```

## 使用步骤

### 第一步：输入 - 获取文章内容

**方式一：RSS 订阅自动拉取**

项目配置了 RSS 自动拉取功能，每天自动从订阅的博客获取最新文章。

- RSS 源配置：`input/hn-popular-blogs-2025.opml`（90+ 技术博客）
- 拉取脚本：`scripts/rss-fetcher/`
- 文章存储：`input/rss/*.json`
- 定时任务：每天 8:00 自动运行（需手动启用 LaunchAgent）

```bash
# 手动运行拉取
npx tsx scripts/rss-fetcher/src/index.ts --full

# 重新抓取完整内容
npx tsx scripts/rss-fetcher/src/index.ts --refetch
```

**方式二：单个 URL**

在对话中请助手将目标网页整理为 Markdown，并保存到 `input/`；在文件 frontmatter 中记录来源 URL。

**存储：**

- 原始内容 → `input/[文章名].md`
- 来源 URL → 存储在文件 frontmatter 中

### 第二步：分析 - 提炼关键见解

在 `analysis/[文章名]/` 中创建分析：

1. **summary.md** - 简要总结 (2-3 句话)
2. **key-points.md** - 主要要点 (列表)
3. **structure.md** - 文章结构解析
4. **insights.md** - 个人见解和观点
5. **quotes.md** - 重要引用片段

**分析框架：**

- 文章的主要论点/论据是什么？
- 有哪些证据支持？
- 有什么影响？
- 你的观点/评价是什么？

### 第三步：输出 - 创建内容

#### 短内容 (X/微信)

位置：`output/short/`

X (Twitter) 规范：

- 最多 280 字符
- 可创建主题帖容纳更长内容
- 适量使用话题标签 (1-3 个)
- 末尾添加原文链接

微信规范：

- 建议最多 2000 字符
- 支持多图
- 可添加文章链接

#### 长内容 (小红书)

位置：`output/long/[文章名]/`

按需准备封面图、多页要点图与正文；图片可用任意设计与生成流程产出，建议竖版 9:16 以适配小红书。

### 第四步：发布

按目标平台（X、微信公众号、小红书等）使用各自官方客户端或你已配置的发布方式完成上传与发布。

## 使用示例

### 示例 1：分析文章并发布到 X

1. "获取这篇文章：https://example.com/tech-article"
2. "分析要点并创建摘要"
3. "写一条短动态 (280 字符以内)，包含一个关键见解"
4. "发布到 X"（按你的发布方式执行）

### 示例 2：创建小红书内容

1. "获取这篇文章：https://example.com/ai-trends"
2. "分析并提炼 5 个关键见解"
3. "创建小红书图文系列，6 张图片"
4. "生成一张封面图"
5. "创建完整的文章内容"

### 示例 3：快速分享

1. "快速分享这个 URL 到 X，加上我的看法： https://..."
2. AI 会获取内容、总结并带上你的观点，你再完成发布步骤

## 提示

- 在 markdown 文件中使用 frontmatter 跟踪元数据
- 将分析和输出分开以便复用
- 使用一致的命名约定：`[日期]-[主题]-[类型].md`
- 发布前预览图片
- 注意不同平台的字符限制

## 平台限制

| 平台 | 限制 | 适用场景 |
|------|------|----------|
| X (Tweet) | 280 字符 | 快速见解、链接 |
| X 主题帖 | 无限制 | 长内容、系列 |
| 微信公众号 | 无严格限制 | 文章、图文 |
| 小红书 | 无严格限制 | 视觉内容、教程 |
