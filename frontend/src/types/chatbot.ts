export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  toolsUsed?: string[];
  timestamp: Date;
}

export interface ChatRequest {
  message: string;
  history: { role: ChatRole; content: string }[];
}

export interface ChatResponse {
  reply: string;
  toolsUsed?: string[];
}
