import { DocumentChunk } from '../interfaces/chatbot.interfaces';

/**
 * TF-IDF based document retriever.
 *
 * Design decision: TF-IDF was chosen over embeddings/vector search because:
 * 1. It requires no external API calls or vector database.
 * 2. It is deterministic and easy to unit test.
 * 3. It is sufficient for a small, focused knowledge base.
 *
 * With more time: replace the score() method with cosine similarity on
 * Anthropic Embeddings vectors stored in pgvector — the interface stays
 * identical, only the scoring implementation changes.
 */
export class DocumentRetriever {
  private idf: Map<string, number> = new Map();

  // Common English stopwords to exclude from TF-IDF scoring
  private readonly STOPWORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be',
    'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
    'would', 'could', 'should', 'may', 'might', 'can', 'not', 'no', 'nor',
    'so', 'yet', 'both', 'either', 'neither', 'it', 'its', 'this', 'that',
    'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him',
    'her', 'us', 'them', 'my', 'your', 'his', 'our', 'their', 'what',
    'which', 'who', 'when', 'where', 'why', 'how', 'all', 'any', 'each',
    'more', 'also', 'up', 'out', 'if', 'about', 'than', 'into', 'through',
  ]);

  /**
   * Tokenize text: lowercase, split on non-alphanumeric characters,
   * remove stopwords and single-character tokens.
   */
  tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 1 && !this.STOPWORDS.has(t));
  }

  /**
   * Build the IDF (Inverse Document Frequency) index from all chunks.
   * Must be called once after all chunks are loaded.
   */
  buildIndex(chunks: DocumentChunk[]): void {
    const N = chunks.length;
    const docFrequency = new Map<string, number>();

    for (const chunk of chunks) {
      const uniqueTerms = new Set(chunk.tokens);
      for (const term of uniqueTerms) {
        docFrequency.set(term, (docFrequency.get(term) ?? 0) + 1);
      }
    }

    this.idf = new Map();
    for (const [term, df] of docFrequency) {
      // Standard IDF formula: log((N + 1) / (df + 1)) + 1  (smoothed)
      this.idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
    }
  }

  /**
   * Compute TF-IDF score for a chunk against a query.
   * TF = (term count in chunk) / (chunk length)
   * Score = sum over query terms of TF * IDF
   */
  private score(chunk: DocumentChunk, queryTokens: string[]): number {
    const chunkLength = chunk.tokens.length || 1;
    const termCounts = new Map<string, number>();
    for (const t of chunk.tokens) {
      termCounts.set(t, (termCounts.get(t) ?? 0) + 1);
    }

    let total = 0;
    for (const qt of queryTokens) {
      const tf = (termCounts.get(qt) ?? 0) / chunkLength;
      const idfVal = this.idf.get(qt) ?? 0;
      total += tf * idfVal;
    }
    return total;
  }

  /**
   * Return the top-K most relevant chunks for a given query string.
   * Chunks with score = 0 are excluded unless all chunks score 0
   * (fallback: return top-K by order to ensure Claude always has context).
   */
  retrieve(query: string, chunks: DocumentChunk[], topK = 4): DocumentChunk[] {
    const queryTokens = this.tokenize(query);

    if (queryTokens.length === 0) {
      return chunks.slice(0, topK);
    }

    const scored = chunks
      .map((chunk) => ({ chunk, score: this.score(chunk, queryTokens) }))
      .sort((a, b) => b.score - a.score);

    // If everything scored 0 (very unlikely), fall back to first topK chunks
    const positiveScores = scored.filter((s) => s.score > 0);
    const source = positiveScores.length > 0 ? positiveScores : scored;
    return source.slice(0, topK).map((s) => s.chunk);
  }
}
