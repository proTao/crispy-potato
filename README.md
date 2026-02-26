# 博客/论文阅读与分析工作区

用于阅读、分析博客文章和论文，并将见解发布到社交媒体的工作区。

## 快速开始

1. **添加要处理的 URL**：在 `input/urls/urls.txt` 中添加要处理的 URL
2. **获取文章**：告诉我 "获取这个 URL: [URL]"
3. **分析内容**：我会提取关键见解并创建分析
4. **创建内容**：生成短帖子或长图文
5. **发布到社交媒体**：发布到 X、微信或小红书

## RSS 订阅自动拉取

自动从 OPML 文件中的 RSS 源拉取最新文章。

### RSS 源配置

RSS 源定义在 `input/hn-popular-blogs-2025.opml` 文件中，包含 90+ 个高质量技术博客。

### 使用方法

```bash
# 进入脚本目录
cd scripts/rss-fetcher

# 每日运行（推荐，会自动获取完整内容）
npx tsx src/index.ts --full

# 拉取全部历史文章
npx tsx src/index.ts --all --full

# 重新抓取已有文章的完整内容
npx tsx src/index.ts --refetch
```

### 定时任务

已配置 macOS LaunchAgent，每天早上 8:00 自动运行：

```bash
# 启用定时任务
cp scripts/rss-fetcher/com.baoyu.rss-fetcher.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.baoyu.rss-fetcher.plist
```

### 输出位置

- 拉取的文章 → `input/rss/*.json`
- 状态记录 → `.data/rss-state.json`

## 详细工作流

请参阅 [AGENTS.md](./AGENTS.md) 了解完整的工作流和可用技能。

## 已安装技能

- `baoyu-url-to-markdown` - URL 转 Markdown
- `baoyu-xhs-images` - 小红书图文生成
- `baoyu-post-to-x` - 发布到 X
- `baoyu-post-to-wechat` - 发布到微信
- `baoyu-infographic` - 信息图生成
- `baoyu-cover-image` - 封面图生成
- `baoyu-image-gen` - AI 图片生成
- `baoyu-article-illustrator` - 文章配图
- `baoyu-markdown-to-html` - Markdown 转 HTML
- `baoyu-tag-manager` - 标签管理与索引

## 标签管理

通过标签快速组织和查找相关文章。

### 常用命令

```bash
# 添加标签
/baoyu-tag-manager add --article "文章标题" --tag "AI,机器学习"

# 查看所有标签
/baoyu-tag-manager list

# 按标签查找文章
/baoyu-tag-manager find --tag "AI"

# 智能推荐标签
/baoyu-tag-manager suggest --article "文章标题"

# 查看文章标签
/baoyu-tag-manager view --article "文章标题"
```

### 工作流建议

分析完文章后，推荐并添加标签：
```
/baoyu-tag-manager suggest --article "GPT-4 发布"
/baoyu-tag-manager add --article "GPT-4 发布" --tag "AI,大模型,重要"
```

需要查找相关主题时：
```
/baoyu-tag-manager find --tag "AI"           # 找所有 AI 文章
/baoyu-tag-manager find --tag "重要,热门"     # 找同时有这两个标签的文章
```

## 目录结构

```
.
├── input/           # 原始输入
├── analysis/        # 分析结果
├── output/          # 准备发布的内容
│   ├── short/      # 短内容
│   └── long/       # 长图文
├── templates/       # 模板
└── .data/          # 数据存储 (标签索引)
```
