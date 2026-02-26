import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, basename } from 'path';

interface TagIndex {
  tags: Record<string, string[]>;
  articles: Record<string, { tags: string[]; path: string; title: string }>;
}

const DATA_DIR = join(process.cwd(), '.data');
const TAG_INDEX_FILE = join(DATA_DIR, 'tags.yaml');

// 读取标签索引
function readTagIndex(): TagIndex {
  if (!existsSync(TAG_INDEX_FILE)) {
    return { tags: {}, articles: {} };
  }
  try {
    const content = readFileSync(TAG_INDEX_FILE, 'utf-8');
    return JSON.parse(content);
  } catch {
    return { tags: {}, articles: {} };
  }
}

// 保存标签索引
function saveTagIndex(index: TagIndex): void {
  if (!existsSync(DATA_DIR)) {
    // 使用 fs 模块创建目录
    require('fs').mkdirSync(DATA_DIR, { recursive: true });
  }
  writeFileSync(TAG_INDEX_FILE, JSON.stringify(index, null, 2), 'utf-8');
}

// 规范化文章 slug
function toSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-').replace(/-+/g, '-');
}

// 从文章文件夹读取标签
function getArticleTags(articlePath: string): string[] {
  const metadataFile = join(articlePath, 'metadata.yaml');
  const summaryFile = join(articlePath, 'summary.md');
  
  let tags: string[] = [];
  
  // 尝试从 metadata.yaml 读取
  if (existsSync(metadataFile)) {
    try {
      const content = readFileSync(metadataFile, 'utf-8');
      const tagMatch = content.match(/tags:\s*\n((?:\s*-\s*.+\n?)+)/);
      if (tagMatch) {
        tags = tagMatch[1].split('\n')
          .map(line => line.replace(/^\s*-\s*/, '').trim())
          .filter(Boolean);
      }
    } catch {}
  }
  
  // 尝试从 summary.md frontmatter 读取
  if (tags.length === 0 && existsSync(summaryFile)) {
    try {
      const content = readFileSync(summaryFile, 'utf-8');
      const tagMatch = content.match(/^---\n[^]*?tags:\s*\[([^\]]+)\][^]*?---/m);
      if (tagMatch) {
        tags = tagMatch[1].split(',').map(t => t.trim().replace(/['"]/g, ''));
      }
    } catch {}
  }
  
  return tags;
}

// 扫描分析文件夹获取所有文章
function scanArticles(): void {
  const index = readTagIndex();
  const analysisDir = join(process.cwd(), 'analysis');
  
  if (!existsSync(analysisDir)) {
    return;
  }
  
  const dirs = readdirSync(analysisDir).filter(name => {
    const path = join(analysisDir, name);
    return statSync(path).isDirectory();
  });
  
  for (const dir of dirs) {
    const articlePath = join(analysisDir, dir);
    const tags = getArticleTags(articlePath);
    
    if (tags.length > 0) {
      const title = dir.replace(/-/g, ' ');
      
      // 更新 articles
      index.articles[dir] = {
        tags,
        path: articlePath,
        title
      };
      
      // 更新 tags 反向索引
      for (const tag of tags) {
        if (!index.tags[tag]) {
          index.tags[tag] = [];
        }
        if (!index.tags[tag].includes(dir)) {
          index.tags[tag].push(dir);
        }
      }
    }
  }
  
  saveTagIndex(index);
}

// 命令: add - 添加标签
function addTag(articleTitle: string, tagsStr: string): string {
  const index = readTagIndex();
  const slug = toSlug(articleTitle);
  const newTags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
  
  // 查找文章
  let articleKey = slug;
  if (!index.articles[articleKey]) {
    // 尝试模糊匹配
    const keys = Object.keys(index.articles);
    articleKey = keys.find(k => k.includes(slug) || slug.includes(k)) || slug;
  }
  
  if (!index.articles[articleKey]) {
    // 创建新文章条目
    index.articles[articleKey] = {
      tags: [],
      path: `analysis/${slug}/`,
      title: articleTitle
    };
  }
  
  // 添加标签
  for (const tag of newTags) {
    if (!index.articles[articleKey].tags.includes(tag)) {
      index.articles[articleKey].tags.push(tag);
      
      // 更新 tags 索引
      if (!index.tags[tag]) {
        index.tags[tag] = [];
      }
      if (!index.tags[tag].includes(articleKey)) {
        index.tags[tag].push(articleKey);
      }
    }
  }
  
  saveTagIndex(index);
  
  return `已为「${articleTitle}」添加标签: ${newTags.join(', ')}`;
}

// 命令: remove - 移除标签
function removeTag(articleTitle: string, tag: string): string {
  const index = readTagIndex();
  const slug = toSlug(articleTitle);
  
  // 查找文章
  let articleKey = Object.keys(index.articles).find(k => 
    k.includes(slug) || slug.includes(k)
  );
  
  if (!articleKey) {
    return `未找到文章: ${articleTitle}`;
  }
  
  // 移除标签
  index.articles[articleKey].tags = index.articles[articleKey].tags.filter(t => t !== tag);
  
  // 更新 tags 索引
  if (index.tags[tag]) {
    index.tags[tag] = index.tags[tag].filter(k => k !== articleKey);
    if (index.tags[tag].length === 0) {
      delete index.tags[tag];
    }
  }
  
  saveTagIndex(index);
  
  return `已从「${articleTitle}」移除标签: ${tag}`;
}

// 命令: list - 列出所有标签
function listTags(): string {
  const index = readTagIndex();
  const tags = Object.keys(index.tags).sort();
  
  if (tags.length === 0) {
    return '暂无标签，请先为文章添加标签。';
  }
  
  let result = `# 全部标签 (${tags.length} 个)\n\n`;
  
  for (const tag of tags) {
    const count = index.tags[tag].length;
    const articles = index.tags[tag].map(k => index.articles[k]?.title || k).join(', ');
    result += `## ${tag} (${count} 篇)\n`;
    result += `  - ${articles}\n\n`;
  }
  
  return result;
}

// 命令: find - 按标签查找
function findByTag(tagsStr: string, mode: 'or' | 'and' = 'or'): string {
  const index = readTagIndex();
  const searchTags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
  
  if (searchTags.length === 0) {
    return '请指定要查找的标签。';
  }
  
  let result: string[] = [];
  
  if (mode === 'or') {
    // 并集：包含任一标签的文章
    const found = new Set<string>();
    for (const tag of searchTags) {
      if (index.tags[tag]) {
        index.tags[tag].forEach(a => found.add(a));
      }
    }
    result = Array.from(found);
  } else {
    // 交集：包含所有标签的文章
    const tagSets = searchTags
      .filter(tag => index.tags[tag])
      .map(tag => new Set(index.tags[tag]));
    
    if (tagSets.length === 0) {
      return `未找到包含标签 "${searchTags.join(', ')}" 的文章。`;
    }
    
    result = [...tagSets.reduce((a, b) => new Set([...a].filter(x => b.has(x))))];
  }
  
  if (result.length === 0) {
    return `未找到包含标签 "${searchTags.join(', ')}" 的文章。`;
  }
  
  let output = `# 找到 ${result.length} 篇文章\n\n`;
  
  for (const articleKey of result) {
    const article = index.articles[articleKey];
    output += `## ${article.title}\n`;
    output += `   标签: ${article.tags.join(', ')}\n`;
    output += `   路径: ${article.path}\n\n`;
  }
  
  return output;
}

// 命令: suggest - 智能推荐标签
function suggestTags(articleTitle: string): string {
  const index = readTagIndex();
  const slug = toSlug(articleTitle);
  const articlePath = join(process.cwd(), 'analysis', slug);
  
  if (!existsSync(articlePath)) {
    return `未找到分析文章: ${articleTitle}`;
  }
  
  // 读取文章关键点
  const keyPointsFile = join(articlePath, 'key-points.md');
  const insightsFile = join(articlePath, 'insights.md');
  
  let content = '';
  if (existsSync(keyPointsFile)) {
    content += readFileSync(keyPointsFile, 'utf-8');
  }
  if (existsSync(insightsFile)) {
    content += '\n' + readFileSync(insightsFile, 'utf-8');
  }
  
  // 基于现有标签和内容推荐
  const allTags = Object.keys(index.tags);
  const recommended: string[] = [];
  
  // 简单关键词匹配
  const keywords: Record<string, string[]> = {
    'AI': ['AI', '人工智能', 'GPT', '大模型', 'LLM'],
    '机器学习': ['机器学习', 'ML', '深度学习', '神经网络'],
    '产品': ['产品', 'PM', '功能', '用户'],
    '设计': ['设计', 'UI', 'UX', '界面'],
    '技术': ['技术', '代码', '架构', '系统'],
    '教程': ['教程', '入门', '学习', '如何'],
    '资讯': ['新闻', '发布', '更新', '新'],
  };
  
  for (const [tag, words] of Object.entries(keywords)) {
    if (words.some(w => content.includes(w))) {
      recommended.push(tag);
    }
  }
  
  if (recommended.length === 0) {
    return `基于文章内容，建议添加以下标签：\n- AI\n- 机器学习\n- 技术\n- 重要\n\n请根据文章主题选择合适的标签。`;
  }
  
  return `基于文章内容，建议添加以下标签：\n${recommended.map(t => `- ${t}`).join('\n')}\n\n使用以下命令添加：\n/baoyu-tag-manager add --article "${articleTitle}" --tag "${recommended.join(',')}"`;
}

// 命令: view - 查看文章标签
function viewArticleTags(articleTitle: string): string {
  const index = readTagIndex();
  const slug = toSlug(articleTitle);
  
  const articleKey = Object.keys(index.articles).find(k => 
    k.includes(slug) || slug.includes(k)
  );
  
  if (!articleKey) {
    return `未找到文章: ${articleTitle}`;
  }
  
  const article = index.articles[articleKey];
  
  return `# ${article.title}\n\n标签: ${article.tags.join(', ')}\n\n路径: ${article.path}`;
}

// 命令: clean - 清理未使用标签
function cleanTags(): string {
  const index = readTagIndex();
  
  // 扫描最新文章
  scanArticles();
  
  const tags = Object.keys(index.tags);
  let cleaned = 0;
  
  for (const tag of tags) {
    if (index.tags[tag].length === 0) {
      delete index.tags[tag];
      cleaned++;
    }
  }
  
  saveTagIndex(index);
  
  return `清理完成，移除了 ${cleaned} 个空标签。`;
}

// 解析命令行参数
function parseArgs(args: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  let i = 0;
  
  while (i < args.length) {
    const arg = args[i];
    
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      
      if (next && !next.startsWith('--')) {
        result[key] = next;
        i += 2;
      } else {
        result[key] = 'true';
        i++;
      }
    } else {
      i++;
    }
  }
  
  return result;
}

// 主入口
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'list';
  const params = parseArgs(args.slice(1));
  
  let output = '';
  
  switch (command) {
    case 'add':
      output = addTag(params.article || '', params.tag || '');
      break;
    case 'remove':
      output = removeTag(params.article || '', params.tag || '');
      break;
    case 'list':
      output = listTags();
      break;
    case 'find':
      output = findByTag(params.tag || '', (params.mode as 'or' | 'and') || 'or');
      break;
    case 'suggest':
      output = suggestTags(params.article || '');
      break;
    case 'view':
      output = viewArticleTags(params.article || '');
      break;
    case 'clean':
      output = cleanTags();
      break;
    case 'scan':
      scanArticles();
      output = '扫描完成，已更新标签索引。';
      break;
    default:
      output = `未知命令: ${command}\n\n可用命令: add, remove, list, find, suggest, view, clean, scan`;
  }
  
  console.log(output);
}

main();
