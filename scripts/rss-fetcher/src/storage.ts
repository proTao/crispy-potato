import fs from 'fs/promises';
import path from 'path';
import TurndownService from 'turndown';
import { RSSItem, RSSSource } from '../types.js';

const turndown = new TurndownService();

export interface ArticleMetadata {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  creator?: string;
  fetchedAt: string;
  content?: string;
  fullContent?: string;
}

export interface FetchState {
  lastFetch: string;
  processedGuids: Record<string, string[]>;
}

const STATE_FILE = path.join(process.cwd(), '.data', 'rss-state.json');
const ARTICLES_DIR = path.join(process.cwd(), 'input', 'rss');

export async function ensureDirectories(): Promise<void> {
  await fs.mkdir(ARTICLES_DIR, { recursive: true });
  await fs.mkdir(path.dirname(STATE_FILE), { recursive: true });
}

export async function loadState(): Promise<FetchState> {
  try {
    const content = await fs.readFile(STATE_FILE, 'utf-8');
    return JSON.parse(content);
  } catch {
    return {
      lastFetch: '',
      processedGuids: {},
    };
  }
}

export async function saveState(state: FetchState): Promise<void> {
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_').substring(0, 100);
}

function generateArticleId(source: RSSSource, item: RSSItem): string {
  const guid = item.guid || item.link;
  const hash = Buffer.from(guid).toString('base64').substring(0, 12);
  return `${sanitizeFilename(source.title)}_${hash}`;
}

async function fetchFullContentFromUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      },
    });
    
    if (!response.ok) return null;
    
    const html = await response.text();
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    
    if (!bodyMatch) return null;
    
    const markdown = turndown.turndown(bodyMatch[1]);
    return markdown.substring(0, 50000);
  } catch {
    return null;
  }
}

export async function saveArticle(
  source: RSSSource,
  item: RSSItem,
  fetchFull: boolean = false
): Promise<string> {
  await ensureDirectories();
  
  const id = generateArticleId(source, item);
  
  let fullContent: string | undefined;
  
  if (fetchFull && !item.content) {
    console.log(`      🔍 Fetching full content: ${item.link}`);
    fullContent = await fetchFullContentFromUrl(item.link) || undefined;
  }
  
  const metadata: ArticleMetadata = {
    title: item.title,
    link: item.link,
    source: source.title,
    pubDate: item.pubDate || item.isoDate || new Date().toISOString(),
    creator: item.creator,
    fetchedAt: new Date().toISOString(),
    content: item.contentSnippet,
    fullContent,
  };
  
  const filePath = path.join(ARTICLES_DIR, `${id}.json`);
  await fs.writeFile(filePath, JSON.stringify(metadata, null, 2));
  
  return id;
}

export async function isArticleProcessed(
  source: RSSSource,
  item: RSSItem
): Promise<boolean> {
  const state = await loadState();
  const guid = item.guid || item.link;
  const processed = state.processedGuids[source.xmlUrl] || [];
  return processed.includes(guid);
}

export async function markAsProcessed(
  source: RSSSource,
  item: RSSItem
): Promise<void> {
  const state = await loadState();
  const guid = item.guid || item.link;
  
  if (!state.processedGuids[source.xmlUrl]) {
    state.processedGuids[source.xmlUrl] = [];
  }
  
  if (!state.processedGuids[source.xmlUrl].includes(guid)) {
    state.processedGuids[source.xmlUrl].push(guid);
  }
  
  state.lastFetch = new Date().toISOString();
  await saveState(state);
}

export async function saveNewArticles(
  source: RSSSource,
  items: RSSItem[],
  markAsProcessedFlag: boolean = true,
  fetchFullContent: boolean = false
): Promise<{ saved: string[]; skipped: number; fullFetched: number }> {
  const saved: string[] = [];
  let skipped = 0;
  let fullFetched = 0;
  
  for (const item of items) {
    if (await isArticleProcessed(source, item)) {
      skipped++;
      continue;
    }
    
    const needFullContent = fetchFullContent && !item.content;
    const id = await saveArticle(source, item, needFullContent);
    saved.push(id);
    
    if (needFullContent) {
      fullFetched++;
    }
    
    if (markAsProcessedFlag) {
      await markAsProcessed(source, item);
    }
  }
  
  return { saved, skipped, fullFetched };
}
