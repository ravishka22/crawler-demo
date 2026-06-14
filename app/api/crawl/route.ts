import { NextRequest, NextResponse } from 'next/server';
import { crawlWebsite } from '@/lib/crawler';
import { saveSite } from '@/lib/site-store';

export const runtime = 'nodejs';
export const maxDuration = 120;

type CrawlBody = {
  url?: string;
  maxPages?: number;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CrawlBody;

    if (!body.url || typeof body.url !== 'string') {
      return NextResponse.json({ error: 'A website URL is required.' }, { status: 400 });
    }

    const site = await crawlWebsite({
      startUrl: body.url,
      maxPages: body.maxPages
    });

    if (site.pages.length === 0) {
      return NextResponse.json(
        { error: 'The crawler did not find enough readable text on this site. Try a different starting URL or allow the site to be crawled.' },
        { status: 422 }
      );
    }

    saveSite(site);

    return NextResponse.json({
      siteId: site.id,
      startUrl: site.startUrl,
      host: site.host,
      pageCount: site.pages.length,
      chunkCount: site.chunks.length,
      pages: site.pages.map((page) => ({
        url: page.url,
        title: page.title,
        characters: page.text.length
      }))
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown crawl error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
