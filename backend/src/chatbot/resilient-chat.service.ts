import { Injectable, Logger, Inject } from "@nestjs/common";
import { ChatMessageDto } from "./dto/chat-message.dto";
import { ChatResponseDto } from "./dto/chat-response.dto";
import { IntentFallbackService } from "./providers/intent-fallback.service";
import {
  IChatAdapter,
  CHAT_ADAPTER_TOKEN,
} from "./interfaces/chatbot.interfaces";

/**
 * Orchestrates the primary LLM adapter with the regex-based fallback.
 *
 * Responsibilities:
 *   - Delegate to the configured IChatAdapter (Anthropic by default).
 *   - On any adapter error, log the reason and fall back to IntentFallbackService.
 *
 * The active adapter is injected by token, so swapping providers (e.g. to OpenAI)
 * requires only changing `useExisting` in ChatbotModule — nothing here changes.
 */
@Injectable()
export class ResilientChatService {
  private readonly logger = new Logger(ResilientChatService.name);

  constructor(
    @Inject(CHAT_ADAPTER_TOKEN)
    private readonly chatAdapter: IChatAdapter,
    private readonly intentFallbackService: IntentFallbackService,
  ) {}

  async chat(dto: ChatMessageDto): Promise<ChatResponseDto> {
    try {
      return await this.chatAdapter.chat(dto);
    } catch (err) {
      this.logger.error(
        `Chat adapter error — activating intent fallback. Reason: ${(err as Error).message}`,
      );
      return this.intentFallbackService.handle(dto.message);
    }
  }
}
