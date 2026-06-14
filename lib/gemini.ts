import { GoogleGenerativeAI } from '@google/generative-ai';
import type { TextChunk } from './types';

export async function answerWithGemini(question: string, chunks: TextChunk[]): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY. Add it to .env.local and restart the dev server.');
  }

  if (chunks.length === 0) {
    return 'I could not find relevant crawled website content for that question. Try crawling more pages or asking a question that appears on the site.';
  }

  const modelName = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const context = chunks
    .map((chunk, index) => {
      return [
        `SOURCE ${index + 1}`,
        `Title: ${chunk.pageTitle}`,
        `URL: ${chunk.pageUrl}`,
        `Content: ${chunk.text}`
      ].join('\n');
    })
    .join('\n\n---\n\n');

  const prompt = `You are an AI assistant answering questions about a crawled website.

Rules:
- Answer only from the provided website context.
- If the answer is not present in the context, say you do not know based on the crawled pages.
- Be concise but useful.
- Include source URLs inline when they support the answer.
- Do not make claims from outside knowledge.

Website context:
${context}

Question: ${question}

Answer:`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}
