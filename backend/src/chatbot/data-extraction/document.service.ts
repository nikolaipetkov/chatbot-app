import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as pdfParse from 'pdf-parse';
import { DocumentChunk, ParsedDocument } from '../interfaces/chatbot.interfaces';
import { DocumentRetriever } from './document-retriever';

/**
 * Loads, parses, and indexes all documents in the knowledge-base directory.
 *
 * Supported formats:
 *  - PDF: text extracted via pdf-parse (images and layout are lost; text content is preserved)
 *  - Markdown: passed as raw string (Claude understands Markdown natively)
 *  - TXT: passed as raw string
 *
 * Design decision: Documents are parsed once at module init and held in memory
 * as chunked, indexed segments. All subsequent requests use the in-memory index.
 * For a small knowledge base (3–10 files), this is the right trade-off.
 * A file watcher could be added to hot-reload documents without restart.
 */
@Injectable()
export class DocumentService implements OnModuleInit {
  private readonly logger = new Logger(DocumentService.name);
  private chunks: DocumentChunk[] = [];
  private readonly retriever = new DocumentRetriever();

  // Approximately 300 tokens ≈ 1,500 characters
  private readonly CHUNK_SIZE = 1500;
  private readonly CHUNK_OVERLAP = 200;

  private readonly knowledgeBasePath = path.resolve(
    process.cwd(),
    'knowledge-base',
  );

  async onModuleInit(): Promise<void> {
    this.logger.log(`Loading knowledge base from: ${this.knowledgeBasePath}`);
    await this.loadDocuments();
    this.retriever.buildIndex(this.chunks);
    this.logger.log(
      `Knowledge base ready: ${this.chunks.length} chunks from ${this.getDocumentCount()} document(s)`,
    );
  }

  private async loadDocuments(): Promise<void> {
    if (!fs.existsSync(this.knowledgeBasePath)) {
      this.logger.warn('knowledge-base directory not found; skipping document load');
      return;
    }

    const files = fs.readdirSync(this.knowledgeBasePath).filter((f) => {
      const ext = path.extname(f).toLowerCase();
      return ['.pdf', '.txt', '.md'].includes(ext);
    });

    for (const file of files) {
      const ext = path.extname(file).toLowerCase().slice(1) as 'pdf' | 'txt' | 'md';
      const filePath = path.join(this.knowledgeBasePath, file);

      try {
        const content = await this.parseFile(filePath, ext);
        const doc: ParsedDocument = { filename: file, format: ext, content };
        const docChunks = this.chunkDocument(doc);
        this.chunks.push(...docChunks);
        this.logger.log(`Parsed ${file} (${ext}) → ${docChunks.length} chunk(s)`);
      } catch (err) {
        this.logger.error(`Failed to parse ${file}: ${(err as Error).message}`);
      }
    }
  }

  private async parseFile(
    filePath: string,
    format: 'pdf' | 'txt' | 'md',
  ): Promise<string> {
    if (format === 'pdf') {
      const buffer = fs.readFileSync(filePath);
      const result = await pdfParse(buffer);
      return result.text;
    }
    // Both TXT and Markdown are read as UTF-8.
    // Markdown is passed as-is; Claude understands MD syntax natively.
    return fs.readFileSync(filePath, 'utf-8');
  }

  /**
   * Split a document into overlapping chunks so that context is not lost
   * at chunk boundaries. Each chunk records its source file for attribution.
   */
  private chunkDocument(doc: ParsedDocument): DocumentChunk[] {
    const text = doc.content.trim();
    if (text.length <= this.CHUNK_SIZE) {
      return [this.makeChunk(doc, text, 0)];
    }

    const chunks: DocumentChunk[] = [];
    let start = 0;
    let index = 0;

    while (start < text.length) {
      const end = Math.min(start + this.CHUNK_SIZE, text.length);
      const slice = text.slice(start, end);
      chunks.push(this.makeChunk(doc, slice, index++));
      if (end === text.length) break;
      start = end - this.CHUNK_OVERLAP;
    }

    return chunks;
  }

  private makeChunk(doc: ParsedDocument, content: string, index: number): DocumentChunk {
    return {
      id: `${doc.filename}::${index}`,
      sourceFile: doc.filename,
      format: doc.format,
      content,
      tokens: this.retriever.tokenize(content),
    };
  }

  /**
   * Retrieve the most relevant chunks for a query and format them as a
   * context string to inject into Claude's system prompt.
   */
  getRelevantContext(query: string, topK = 4): string {
    if (this.chunks.length === 0) {
      return '(No knowledge base documents are loaded.)';
    }

    const relevant = this.retriever.retrieve(query, this.chunks, topK);

    return relevant
      .map(
        (chunk) =>
          `--- Source: ${chunk.sourceFile} ---\n${chunk.content}`,
      )
      .join('\n\n');
  }

  private getDocumentCount(): number {
    return new Set(this.chunks.map((c) => c.sourceFile)).size;
  }
}
