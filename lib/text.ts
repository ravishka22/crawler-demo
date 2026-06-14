import type { CrawledPage, Source, TextChunk } from './types';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'for', 'from', 'has', 'have', 'he', 'her', 'his', 'i', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'our', 'she', 'that', 'the', 'their', 'they', 'this', 'to', 'was', 'we', 'were', 'will', 'with', 'you', 'your'
]);

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function chunkPages(pages: CrawledPage[], chunkSize = 1400, overlap = 180): TextChunk[] {
  const chunks: TextChunk[] = [];

  for (const page of pages) {
    const source = normalizeWhitespace(page.text);
    if (!source) continue;

    let start = 0;
    let chunkNumber = 0;

    while (start < source.length) {
      const end = Math.min(start + chunkSize, source.length);
      const text = source.slice(start, end).trim();

      if (text.length > 40) {
        chunks.push({
          id: `${page.url}#chunk-${chunkNumber}`,
          pageUrl: page.url,
          pageTitle: page.title || page.url,
          text
        });
      }

      if (end === source.length) break;
      start = Math.max(0, end - overlap);
      chunkNumber += 1;
    }
  }

  return chunks;
}

function tokenize(value: string): string[] {
  return normalizeWhitespace(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

export function rankChunks(question: string, chunks: TextChunk[], limit = 8): TextChunk[] {
  const terms = tokenize(question);
  if (terms.length === 0) return chunks.slice(0, limit);

  const uniqueTerms = Array.from(new Set(terms));

  return chunks
    .map((chunk) => {
      const haystack = `${chunk.pageTitle} ${chunk.pageUrl} ${chunk.text}`.toLowerCase();
      let score = 0;

      for (const term of uniqueTerms) {
        const exactMatches = haystack.match(new RegExp(`\\b${escapeRegExp(term)}\\b`, 'g'))?.length ?? 0;
        const partialMatches = haystack.includes(term) ? 1 : 0;
        score += exactMatches * 3 + partialMatches;
      }

      // Prefer chunks that mention many distinct query terms.
      const coverage = uniqueTerms.filter((term) => haystack.includes(term)).length;
      score += coverage * 5;

      return { chunk, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ chunk }) => chunk);
}

export function chunksToSources(chunks: TextChunk[]): Source[] {
  const seen = new Set<string>();
  const sources: Source[] = [];

  for (const chunk of chunks) {
    if (seen.has(chunk.pageUrl)) continue;
    seen.add(chunk.pageUrl);
    sources.push({
      url: chunk.pageUrl,
      title: chunk.pageTitle,
      snippet: chunk.text.slice(0, 260) + (chunk.text.length > 260 ? '…' : '')
    });
  }

  return sources;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
