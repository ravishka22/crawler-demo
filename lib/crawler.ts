import { CheerioCrawler } from '@crawlee/cheerio';
import { log } from '@crawlee/core';
import crypto from 'node:crypto';
import type { CrawledPage, SiteIndex } from './types';
import { chunkPages, normalizeWhitespace } from './text';

const DEFAULT_MAX_PAGES = Number(process.env.MAX_CRAWL_PAGES ?? 25);
const MAX_ALLOWED_PAGES = 75;

export type CrawlOptions = {
  startUrl: string;
  maxPages?: number;
};

export async function crawlWebsite({ startUrl, maxPages }: CrawlOptions): Promise<SiteIndex> {
  const normalizedStartUrl = normalizeHttpUrl(startUrl);
  const start = new URL(normalizedStartUrl);
  const host = start.hostname;
  const limit = clampMaxPages(maxPages ?? DEFAULT_MAX_PAGES);
  const pages = new Map<string, CrawledPage>();

  log.setLevel(log.LEVELS.WARNING);

  const crawler = new CheerioCrawler({
    maxRequestsPerCrawl: limit,
    maxConcurrency: 4,
    requestHandlerTimeoutSecs: 30,
    navigationTimeoutSecs: 20,
    async requestHandler({ request, $, enqueueLinks }) {
      const currentUrl = canonicalizeUrl(request.loadedUrl ?? request.url);
      if (!currentUrl) return;

      const current = new URL(currentUrl);
      if (current.hostname !== host) return;

      $('script, style, noscript, svg, canvas, iframe, form, input, button').remove();
      $('nav, footer, aside, [aria-hidden="true"], [hidden]').remove();

      const title = normalizeWhitespace($('title').first().text() || $('h1').first().text() || currentUrl);
      const description = normalizeWhitespace($('meta[name="description"]').attr('content') ?? '');
      const headings = $('h1, h2, h3')
        .map((_, element) => normalizeWhitespace($(element).text()))
        .get()
        .filter(Boolean)
        .join(' | ');
      const mainText = normalizeWhitespace(($('main').first().text() || $('article').first().text() || $('body').text()) ?? '');
      const text = normalizeWhitespace([title, description, headings, mainText].filter(Boolean).join('\n\n'));

      if (text.length > 80 && !pages.has(currentUrl)) {
        pages.set(currentUrl, {
          url: currentUrl,
          title,
          text,
          crawledAt: new Date().toISOString()
        });
      }

      await enqueueLinks({
        selector: 'a[href]',
        strategy: 'same-hostname',
        transformRequestFunction(requestOptions) {
          try {
            const nextUrl = canonicalizeUrl(requestOptions.url);
            if (!nextUrl) return false;
            const parsed = new URL(nextUrl);

            if (parsed.hostname !== host) return false;
            if (!['http:', 'https:'].includes(parsed.protocol)) return false;
            if (looksLikeBinaryAsset(parsed.pathname)) return false;

            requestOptions.url = nextUrl;
            return requestOptions;
          } catch {
            return false;
          }
        }
      });
    },
    failedRequestHandler({ request }, error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Failed to crawl ${request.url}: ${message}`);
    }
  });

  await crawler.run([normalizedStartUrl]);

  const crawledPages = Array.from(pages.values());
  const chunks = chunkPages(crawledPages);

  return {
    id: crypto.randomUUID(),
    startUrl: normalizedStartUrl,
    host,
    pages: crawledPages,
    chunks,
    createdAt: new Date().toISOString()
  };
}

function normalizeHttpUrl(value: string): string {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const parsed = new URL(withProtocol);

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http and https URLs are supported.');
  }

  parsed.hash = '';
  return parsed.toString();
}

function canonicalizeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    url.hash = '';

    // Avoid duplicate URLs caused by common tracking parameters.
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid|mc_)/i.test(key)) {
        url.searchParams.delete(key);
      }
    }

    return url.toString();
  } catch {
    return null;
  }
}

function clampMaxPages(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MAX_PAGES;
  return Math.max(1, Math.min(MAX_ALLOWED_PAGES, Math.floor(value)));
}

function looksLikeBinaryAsset(pathname: string): boolean {
  return /\.(?:7z|avi|bmp|css|csv|doc|docx|eot|gif|gz|ico|jpeg|jpg|js|json|mov|mp3|mp4|ogg|otf|pdf|png|ppt|pptx|rar|svg|tar|ttf|webm|webp|woff|woff2|xls|xlsx|xml|zip)$/i.test(pathname);
}
