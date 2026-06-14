# Website AI Assistant

A **Next.js + Node.js** app that uses the open-source [Crawlee](https://crawlee.dev/) scraper to browse a multi-page website, extract readable text, and answer questions using **Gemini**.

## Features

- Crawl multiple same-domain pages from a starting URL
- Extract page title, headings, and readable body text
- Chunk and rank website content for question answering
- Use Gemini to generate grounded answers with source URLs
- Simple Next.js UI and Node.js API routes

## Quick start

```bash
npm install
cp .env.example .env.local
# edit .env.local and set GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000.

## How it works

1. `POST /api/crawl` accepts a website URL and max page count.
2. Crawlee visits same-domain pages and extracts normalized text.
3. The server stores the crawl in memory for the current Node.js process.
4. `POST /api/ask` ranks chunks with lexical search and sends the most relevant context to Gemini.
5. Gemini is instructed to answer only from crawled context and cite source URLs.

## Important production notes

This demo keeps crawl data in memory. For production, replace `lib/site-store.ts` with Redis, Postgres, S3, or a vector database. Also consider:

- Background jobs for large crawls
- Robots.txt and rate-limit policies
- User authentication and per-user crawl ownership
- Vector embeddings for better semantic retrieval
- Streaming responses from Gemini

## Environment variables

```bash
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-1.5-flash
MAX_CRAWL_PAGES=25
```
