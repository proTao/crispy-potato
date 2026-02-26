export interface RSSSource {
  title: string;
  xmlUrl: string;
  htmlUrl: string;
}

/**
 * 解析 OPML 文件，提取所有 RSS 源
 */
export function parseOPML(opmlContent: string): RSSSource[] {
  const sources: RSSSource[] = [];
  
  // 使用正则解析 OPML 文件中的 outline 元素
  const outlineRegex = /<outline[^>]*type="rss"[^>]*>/gi;
  let match;
  
  while ((match = outlineRegex.exec(opmlContent)) !== null) {
    const line = match[0];
    
    const titleMatch = line.match(/title="([^"]*)"/) || line.match(/text="([^"]*)"/);
    const xmlUrlMatch = line.match(/xmlUrl="([^"]*)"/);
    const htmlUrlMatch = line.match(/htmlUrl="([^"]*)"/);
    
    if (xmlUrlMatch) {
      sources.push({
        title: titleMatch ? titleMatch[1] : xmlUrlMatch[1],
        xmlUrl: xmlUrlMatch[1],
        htmlUrl: htmlUrlMatch ? htmlUrlMatch[1] : '',
      });
    }
  }
  
  return sources;
}

/**
 * 从文件读取 OPML 内容
 */
export async function readOPMLFile(filePath: string): Promise<string> {
  const fs = await import('fs/promises');
  return fs.readFile(filePath, 'utf-8');
}
