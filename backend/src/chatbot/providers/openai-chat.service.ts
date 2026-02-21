import { Injectable, Logger, NotImplementedException } from "@nestjs/common";
import { ChatMessageDto } from "../dto/chat-message.dto";
import { ChatResponseDto } from "../dto/chat-response.dto";
import { IChatAdapter } from "../interfaces/chatbot.interfaces";

/**
 * Stub OpenAI chat adapter implementing IChatAdapter.
 *
 * To activate:
 *   1. npm install openai
 *   2. Inject ConfigService and read OPENAI_API_KEY.
 *   3. Initialise `new OpenAI({ apiKey })` in the constructor.
 *   4. Implement the agentic tool loop mirroring ChatService.
 *   5. In ChatbotModule, change `useExisting: ChatService` to `useExisting: OpenAiChatService`.
 */
@Injectable()
export class OpenAiChatService implements IChatAdapter {
  private readonly logger = new Logger(OpenAiChatService.name);

  async chat(_dto: ChatMessageDto): Promise<ChatResponseDto> {
    this.logger.warn("OpenAiChatService.chat() is not yet implemented");
    throw new NotImplementedException(
      "OpenAI adapter is not yet implemented. See TODO in openai-chat.service.ts",
    );
  }
}
