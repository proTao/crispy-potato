import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

interface CLIArgs {
  input?: string;
  url?: string;
  content?: string;
  outputDir?: string;
}

function parseArgs(): CLIArgs {
  const args = process.argv.slice(2);
  const result: CLIArgs = {};
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--url" && i + 1 < args.length) {
      result.url = args[++i];
    } else if (arg === "--content" && i + 1 < args.length) {
      result.content = args[++i];
    } else if (!arg.startsWith("--")) {
      result.input = arg;
    }
  }
  
  return result;
}

function extractTitleFromContent(content: string): string {
  const titleMatch = content.match(/^#\ (.+)$/m);
  if (titleMatch) {
    return titleMatch[1].trim();
  }
  
  const fmMatch = content.match(/title:\s*"(.+)"/);
  if (fmMatch) {
    return fmMatch[1].trim();
  }
  
  return "untitled";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 50);
}

function extractMetadata(content: string) {
  const urlMatch = content.match(/url:\s*(.+)/);
  const authorMatch = content.match(/author:\s*(.+)/);
  const dateMatch = content.match(/published:\s*(.+)/);
  const sourceMatch = content.match(/source:\s*(.+)/);
  
  return {
    url: urlMatch?.[1]?.trim(),
    author: authorMatch?.[1]?.trim(),
    date: dateMatch?.[1]?.trim(),
    source: sourceMatch?.[1]?.trim(),
  };
}

function generateSummary(content: string, metadata: any): string {
  const lines = ["---"];
  if (metadata.url) lines.push(`source: ${metadata.url}`);
  if (metadata.author) lines.push(`author: ${metadata.author}`);
  if (metadata.date) lines.push(`date: ${metadata.date}`);
  lines.push("---");
  lines.push("");
  lines.push("# 核心论点");
  lines.push("");
  lines.push("请根据文章内容，提取并撰写核心论点：");
  lines.push("");
  lines.push("1. 作者最核心的观点是什么？");
  lines.push("2. 文章试图回答什么问题？");
  lines.push("3. 最终结论是什么？");
  lines.push("");
  lines.push("注意：使用流畅的段落而非分点列表，保留论证的逻辑脉络。");
  
  return lines.join("\n");
}

function generateKeyPoints(content: string, metadata: any): string {
  const lines = ["---"];
  if (metadata.source) lines.push(`source: ${metadata.source}`);
  lines.push("---");
  lines.push("");
  lines.push("# 关键要点");
  lines.push("");
  lines.push("请提炼文章中的主要论点和论据：");
  lines.push("");
  lines.push("- 不要使用纯粹的分点列表");
  lines.push("- 用流畅的段落将要点有机串联");
  lines.push("- 保留要点之间的逻辑衔接");
  lines.push("- 让读者能够跟随作者的思考脉络");
  lines.push("");
  lines.push("关键问题：");
  lines.push("1. 文章提出了哪些重要观点？");
  lines.push("2. 这些观点之间如何相互支撑？");
  lines.push("3. 作者使用了哪些论据来支持观点？");
  
  return lines.join("\n");
}

function generateStructure(content: string, metadata: any): string {
  const lines = ["---"];
  if (metadata.source) lines.push(`source: ${metadata.source}`);
  lines.push("---");
  lines.push("");
  lines.push("# 文章结构分析");
  lines.push("");
  lines.push("请分析文章的论证结构：");
  lines.push("");
  lines.push("### 开头");
  lines.push("- 如何引入问题");
  lines.push("- 如何奠定基调");
  lines.push("");
  lines.push("### 主体");
  lines.push("- 如何层层递进");
  lines.push("- 如何展开论证");
  lines.push("- 论证方法（举例、类比、对比、引用等）");
  lines.push("");
  lines.push("### 结尾");
  lines.push("- 如何收束全文");
  lines.push("- 如何升华主题");
  lines.push("");
  lines.push("## 思考线索");
  lines.push("");
  lines.push("如果文章有清晰的思考过程（如\"一开始我认为X，但后来发现Y\"），请在结构分析中体现这种思考的演进。");
  
  return lines.join("\n");
}

function generateInsights(content: string, metadata: any): string {
  const lines = ["---"];
  if (metadata.source) lines.push(`source: ${metadata.source}`);
  lines.push("---");
  lines.push("");
  lines.push("# 个人见解");
  lines.push("");
  lines.push("请撰写您的个人见解：");
  lines.push("");
  lines.push("### 文章价值");
  lines.push("- 文章的核心价值在哪里？");
  lines.push("- 有哪些亮点值得注意？");
  lines.push("");
  lines.push("### 争议探讨");
  lines.push("- 哪些观点可能存在争议？");
  lines.push("- 哪些论证可能存在漏洞？");
  lines.push("");
  lines.push("### 启发思考");
  lines.push("- 对您有什么启发？");
  lines.push("- 与其他相关观点有何联系或对比？");
  
  return lines.join("\n");
}

function generateQuotes(content: string, metadata: any): string {
  const lines = ["---"];
  if (metadata.source) lines.push(`source: ${metadata.source}`);
  lines.push("---");
  lines.push("");
  lines.push("# 重要引用");
  lines.push("");
  lines.push("请提取文章中的重要引文：");
  lines.push("");
  lines.push("### 核心观点");
  lines.push("精炼表述核心观点的原文引述");
  lines.push("");
  lines.push("### 重要数据");
  lines.push("关键数据或事实的原文引述");
  lines.push("");
  lines.push("### 有力表达");
  lines.push("精彩修辞或表达的原文引述");
  lines.push("");
  lines.push("### 深思金句");
  lines.push("值得反复品味的原文引述");
  
  return lines.join("\n");
}

async function main() {
  const args = parseArgs();
  
  let content = "";
  let title = "untitled";
  
  if (args.url) {
    console.log("Fetching URL...");
    console.log("Please use baoyu-url-to-markdown first to get the content");
    process.exit(1);
  } else if (args.content) {
    content = args.content;
    title = extractTitleFromContent(content);
  } else if (args.input) {
    console.log(`Reading input file: ${args.input}`);
    content = readFileSync(args.input, "utf-8");
    title = extractTitleFromContent(content);
  } else {
    console.log("Usage:");
    console.log("  bun scripts/analyze.ts <input-file> [output-dir]");
    console.log("  bun scripts/analyze.ts --content '<markdown-content>' [output-dir]");
    process.exit(1);
  }
  
  const slug = slugify(title);
  const outputDir = args.outputDir || join(process.cwd(), "analysis", slug);
  
  console.log(`Article title: ${title}`);
  console.log(`Output directory: ${outputDir}`);
  
  const metadata = extractMetadata(content);
  
  const analysis = {
    summary: generateSummary(content, metadata),
    keyPoints: generateKeyPoints(content, metadata),
    structure: generateStructure(content, metadata),
    insights: generateInsights(content, metadata),
    quotes: generateQuotes(content, metadata),
  };
  
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }
  
  const files = {
    "summary.md": analysis.summary,
    "key-points.md": analysis.keyPoints,
    "structure.md": analysis.structure,
    "insights.md": analysis.insights,
    "quotes.md": analysis.quotes,
  };
  
  for (const [filename, fileContent] of Object.entries(files)) {
    const filepath = join(outputDir, filename);
    writeFileSync(filepath, fileContent);
    console.log(`✓ Created: ${filepath}`);
  }
  
  console.log("\nAnalysis complete!");
}

main().catch(console.error);
