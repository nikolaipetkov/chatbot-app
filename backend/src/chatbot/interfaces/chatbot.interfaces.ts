export interface ParsedDocument {
  filename: string;
  format: 'pdf' | 'txt' | 'md';
  content: string;
}

export interface DocumentChunk {
  id: string;
  sourceFile: string;
  format: 'pdf' | 'txt' | 'md';
  content: string;
  tokens: string[]; // pre-tokenized for TF-IDF
}

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

import { ChatMessageDto } from '../dto/chat-message.dto';
import { ChatResponseDto } from '../dto/chat-response.dto';

/**
 * Injection token for the active chat adapter.
 * Register a concrete adapter against this token in ChatbotModule.
 * To swap providers (e.g. Anthropic → OpenAI), change useExisting in the
 * module — nothing else needs to change.
 */
export const CHAT_ADAPTER_TOKEN = 'CHAT_ADAPTER_TOKEN';

/**
 * Contract every LLM provider adapter must satisfy.
 * Implementations call their respective API and return a ChatResponseDto.
 * Error handling and fallback orchestration live in ResilientChatService.
 */
export interface IChatAdapter {
  chat(dto: ChatMessageDto): Promise<ChatResponseDto>;
}
