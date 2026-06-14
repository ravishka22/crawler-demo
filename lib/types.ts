export type CrawledPage = {
  url: string;
  title: string;
  text: string;
  crawledAt: string;
};

export type TextChunk = {
  id: string;
  pageUrl: string;
  pageTitle: string;
  text: string;
};

export type SiteIndex = {
  id: string;
  startUrl: string;
  host: string;
  pages: CrawledPage[];
  chunks: TextChunk[];
  createdAt: string;
};

export type Source = {
  url: string;
  title: string;
  snippet: string;
};
