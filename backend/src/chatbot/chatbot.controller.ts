import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ResilientChatService } from './resilient-chat.service';
import { ChatMessageDto } from './dto/chat-message.dto';
import { ChatResponseDto } from './dto/chat-response.dto';

@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatService: ResilientChatService) {}

  @Post('message')
  @HttpCode(HttpStatus.OK)
  async sendMessage(@Body() dto: ChatMessageDto): Promise<ChatResponseDto> {
    return this.chatService.chat(dto);
  }
}
