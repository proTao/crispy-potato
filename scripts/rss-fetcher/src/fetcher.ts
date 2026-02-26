import Parser from 'rss-parser';
import { RSSSource } from './parse-opml.js';

export interface RSSItem {
  title: string;
  link: string;
  content: string;
  contentSnippet?: string;
  pubDate?: string;
  isoDate?: string;
  creator?: string;
  guid?: string;
}

export interface FeedResult {
  source: RSSSource;
  items: RSSItem[];
  error?: string;
}

const parser = new Parser({
  customFields: {
    item: [
      ['content:encoded', 'contentEncoded'],
      ['dc:creator', 'creator'],
    ],
  },
});

export async function fetchFeed(source: RSSSource): Promise<FeedResult> {
  try {
    const feed = await parser.parseURL(source.xmlUrl);
    
    const items: RSSItem[] = feed.items.map((item) => ({
      title: item.title || 'Untitled',
      link: item.link || '',
      content: item.contentEncoded || item.content || item.contentSnippet || '',
      contentSnippet: item.contentSnippet || item.content?.substring(0, 200),
      pubDate: item.pubDate,
      isoDate: item.isoDate,
      creator: item.creator,
      guid: item.guid || item.link,
    }));
    
    return { source, items };
  } catch (error) {
    return {
      source,
      items: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function fetchAllFeeds(
  sources: RSSSource[],
  onProgress?: (current: number, total: number) => void
): Promise<FeedResult[]> {
  const results: FeedResult[] = [];
  
  for (let i = 0; i < sources.length; i++) {
    if (onProgress) {
      onProgress(i + 1, sources.length);
    }
    
    const result = await fetchFeed(sources[i]);
    results.push(result);
    
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  
  return results;
}
