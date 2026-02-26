export interface RSSSource {
  title: string;
  xmlUrl: string;
  htmlUrl: string;
}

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
