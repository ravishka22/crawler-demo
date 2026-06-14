import { NextResponse } from 'next/server';
import { listSites } from '@/lib/site-store';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    sites: listSites().map((site) => ({
      id: site.id,
      startUrl: site.startUrl,
      host: site.host,
      pageCount: site.pages.length,
      chunkCount: site.chunks.length,
      createdAt: site.createdAt
    }))
  });
}
