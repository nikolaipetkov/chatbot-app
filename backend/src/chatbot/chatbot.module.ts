import { Module } from '@nestjs/common';
import { ChatbotController } from './chatbot.controller';
import { AnthropicChatService } from './providers/anthropic-chat.service';
import { DocumentService } from './data-extraction/document.service';
import { DynamicDataService } from './data-extraction/dynamic-data.service';
import { IntentFallbackService } from './providers/intent-fallback.service';
import { ResilientChatService } from './resilient-chat.service';
import { CHAT_ADAPTER_TOKEN } from './interfaces/chatbot.interfaces';
// To switch to OpenAI: import OpenAiChatService from './providers/openai-chat.service' and change useExisting below.

@Module({
  controllers: [ChatbotController],
  providers: [
    AnthropicChatService,
    { provide: CHAT_ADAPTER_TOKEN, useExisting: AnthropicChatService },
    ResilientChatService,
    DocumentService,
    DynamicDataService,
    IntentFallbackService,
  ],
})
export class ChatbotModule {}
