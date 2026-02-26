import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseOPML, readOPMLFile } from './parse-opml.js';
import { fetchAllFeeds } from './fetcher.js';
import { saveNewArticles, loadState, saveArticle, ArticleMetadata } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const OPML_PATH = path.join(process.cwd(), 'input', 'hn-popular-blogs-2025.opml');
const ARTICLES_DIR = path.join(process.cwd(), 'input', 'rss');

async function refetchMissingContent() {
  console.log('🔄 Refetching missing full content...\n');
  
  const files = await fs.readdir(ARTICLES_DIR);
  const jsonFiles = files.filter(f => f.endsWith('.json'));
  
  console.log(`   Found ${jsonFiles.length} articles\n`);
  
  let updated = 0;
  let errors = 0;
  
  for (let i = 0; i < jsonFiles.length; i++) {
    const file = jsonFiles[i];
    const filePath = path.join(ARTICLES_DIR, file);
    
    const content = await fs.readFile(filePath, 'utf-8');
    const metadata: ArticleMetadata = JSON.parse(content);
    
    if (metadata.fullContent) continue;
    
    process.stdout.write(`\r   Progress: ${i + 1}/${jsonFiles.length}`);
    
    try {
      const response = await fetch(metadata.link, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        },
      });
      
      if (response.ok) {
        const html = await response.text();
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        
        if (bodyMatch) {
          const TurndownService = (await import('turndown')).default;
          const turndown = new TurndownService();
          const markdown = turndown.turndown(bodyMatch[1]);
          metadata.fullContent = markdown.substring(0, 50000);
          
          await fs.writeFile(filePath, JSON.stringify(metadata, null, 2));
          updated++;
        }
      }
    } catch {
      errors++;
    }
    
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  console.log('\n\n📊 Summary:');
  console.log(`   Updated: ${updated}`);
  console.log(`   Errors: ${errors}`);
  console.log('\n✨ Done!');
}

async function main() {
  const fetchAll = process.argv.includes('--all');
  const fetchFull = process.argv.includes('--full');
  const refetch = process.argv.includes('--refetch');
  
  if (refetch) {
    await refetchMissingContent();
    return;
  }
  
  console.log('📡 RSS Fetcher Starting...\n');
  if (fetchFull) console.log('   ⚡ Will fetch full content for articles without RSS content\n');
  
  console.log('📂 Loading OPML file...');
  const opmlContent = await readOPMLFile(OPML_PATH);
  const sources = parseOPML(opmlContent);
  console.log(`   Found ${sources.length} RSS sources\n`);
  
  const state = await loadState();
  console.log(`📅 Last fetch: ${state.lastFetch || 'Never'}\n`);
  
  console.log('🔄 Fetching feeds...');
  const results = await fetchAllFeeds(sources, (current, total) => {
    process.stdout.write(`\r   Progress: ${current}/${total}`);
  });
  console.log('\n');
  
  let totalSaved = 0;
  let totalSkipped = 0;
  let totalFullFetched = 0;
  let errors = 0;
  
  for (const result of results) {
    if (result.error) {
      console.log(`   ❌ ${result.source.title}: ${result.error}`);
      errors++;
      continue;
    }
    
    const items = fetchAll 
      ? result.items 
      : result.items.slice(0, 5);
    
    const { saved, skipped, fullFetched } = await saveNewArticles(
      result.source, 
      items, 
      !fetchAll,
      fetchFull
    );
    
    if (saved.length > 0 || skipped > 0) {
      console.log(`   ✅ ${result.source.title}: ${saved.length} new, ${skipped} skipped${fullFetched > 0 ? `, ${fullFetched} full fetched` : ''}`);
      totalSaved += saved.length;
      totalSkipped += skipped;
      totalFullFetched += fullFetched;
    }
  }
  
  console.log('\n📊 Summary:');
  console.log(`   New articles: ${totalSaved}`);
  console.log(`   Skipped (already processed): ${totalSkipped}`);
  console.log(`   Full content fetched: ${totalFullFetched}`);
  console.log(`   Errors: ${errors}`);
  console.log('\n✨ Done!');
}

main().catch(console.error);
