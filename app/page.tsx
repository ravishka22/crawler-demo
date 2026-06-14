'use client';

import { FormEvent, useMemo, useState } from 'react';

type CrawledPageSummary = {
  url: string;
  title: string;
  characters: number;
};

type CrawlResult = {
  siteId: string;
  startUrl: string;
  host: string;
  pageCount: number;
  chunkCount: number;
  pages: CrawledPageSummary[];
};

type Source = {
  url: string;
  title: string;
  snippet: string;
};

type Message = {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
};

export default function Home() {
  const [url, setUrl] = useState('https://docs.crawlee.dev/');
  const [maxPages, setMaxPages] = useState(12);
  const [crawlResult, setCrawlResult] = useState<CrawlResult | null>(null);
  const [question, setQuestion] = useState('What is this website about?');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isCrawling, setIsCrawling] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAsk = useMemo(() => Boolean(crawlResult?.siteId) && question.trim().length > 1 && !isAsking, [crawlResult, question, isAsking]);

  async function handleCrawl(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsCrawling(true);
    setMessages([]);
    setCrawlResult(null);

    try {
      const response = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, maxPages })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to crawl website.');
      }

      setCrawlResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to crawl website.');
    } finally {
      setIsCrawling(false);
    }
  }

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!crawlResult) return;

    const trimmedQuestion = question.trim();
    setError(null);
    setIsAsking(true);
    setMessages((current) => [...current, { role: 'user', content: trimmedQuestion }]);
    setQuestion('');

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: crawlResult.siteId, question: trimmedQuestion })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to answer question.');
      }

      setMessages((current) => [...current, { role: 'assistant', content: data.answer, sources: data.sources ?? [] }]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to answer question.');
    } finally {
      setIsAsking(false);
    }
  }

  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Next.js + Node.js + Crawlee + Gemini</p>
          <h1>Website AI Assistant</h1>
          <p className="subtitle">
            Crawl a multi-page website, build a local context index, and ask Gemini grounded questions about the crawled pages.
          </p>
        </div>
        <div className="heroCard">
          <span className="statusDot" />
          <strong>Node runtime</strong>
          <small>Open-source scraper with Gemini Q&amp;A</small>
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <h2>1. Crawl a website</h2>
          <form onSubmit={handleCrawl} className="formStack">
            <label>
              Website URL
              <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" required />
            </label>
            <label>
              Max pages
              <input
                type="number"
                min={1}
                max={75}
                value={maxPages}
                onChange={(event) => setMaxPages(Number(event.target.value))}
              />
            </label>
            <button type="submit" disabled={isCrawling}>
              {isCrawling ? 'Crawling pages…' : 'Crawl website'}
            </button>
          </form>

          {crawlResult && (
            <div className="crawlSummary">
              <div>
                <strong>{crawlResult.pageCount}</strong>
                <span>pages</span>
              </div>
              <div>
                <strong>{crawlResult.chunkCount}</strong>
                <span>chunks</span>
              </div>
              <div>
                <strong>{crawlResult.host}</strong>
                <span>host</span>
              </div>
            </div>
          )}

          {crawlResult && (
            <details className="pagesList">
              <summary>View crawled pages</summary>
              <ul>
                {crawlResult.pages.map((page) => (
                  <li key={page.url}>
                    <a href={page.url} target="_blank" rel="noreferrer">
                      {page.title || page.url}
                    </a>
                    <small>{page.characters.toLocaleString()} characters</small>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <div className="panel chatPanel">
          <h2>2. Ask questions</h2>
          <div className="chatWindow" aria-live="polite">
            {messages.length === 0 ? (
              <div className="emptyState">
                <p>Crawl a site, then ask questions like:</p>
                <ul>
                  <li>What products or services are described?</li>
                  <li>Summarize the documentation.</li>
                  <li>Where can I find pricing or contact information?</li>
                </ul>
              </div>
            ) : (
              messages.map((message, index) => (
                <article key={`${message.role}-${index}`} className={`message ${message.role}`}>
                  <div className="messageLabel">{message.role === 'user' ? 'You' : 'Assistant'}</div>
                  <p>{message.content}</p>
                  {message.sources && message.sources.length > 0 && (
                    <div className="sources">
                      <strong>Sources</strong>
                      {message.sources.map((source) => (
                        <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                          {source.title || source.url}
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>

          <form onSubmit={handleAsk} className="askForm">
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={crawlResult ? 'Ask about the crawled website…' : 'Crawl a website first…'}
              disabled={!crawlResult || isAsking}
            />
            <button type="submit" disabled={!canAsk}>
              {isAsking ? 'Asking…' : 'Ask'}
            </button>
          </form>
        </div>
      </section>

      {error && <div className="errorBox">{error}</div>}
    </main>
  );
}
