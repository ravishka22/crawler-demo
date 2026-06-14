import { NextRequest, NextResponse } from 'next/server';
import { answerWithGemini } from '@/lib/gemini';
import { getSite } from '@/lib/site-store';
import { chunksToSources, rankChunks } from '@/lib/text';

export const runtime = 'nodejs';
export const maxDuration = 60;

type AskBody = {
  siteId?: string;
  question?: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AskBody;

    if (!body.siteId || typeof body.siteId !== 'string') {
      return NextResponse.json({ error: 'siteId is required. Crawl a website first.' }, { status: 400 });
    }

    if (!body.question || typeof body.question !== 'string' || body.question.trim().length < 2) {
      return NextResponse.json({ error: 'A question is required.' }, { status: 400 });
    }

    const site = getSite(body.siteId);
    if (!site) {
      return NextResponse.json({ error: 'Crawl not found. Re-crawl the website and try again.' }, { status: 404 });
    }

    const relevantChunks = rankChunks(body.question, site.chunks, 10);
    const answer = await answerWithGemini(body.question, relevantChunks);
    const sources = chunksToSources(relevantChunks);

    return NextResponse.json({ answer, sources });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown question answering error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
