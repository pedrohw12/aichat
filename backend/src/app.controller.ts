/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/ban-ts-comment */
// src/ai-chat/ai-chat.controller.ts
import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
import { ChatMessageDto, ChatResponseDto } from './chat.dto';
import { AiChatService } from './app.service';

@Controller('ai-chat')
export class AiChatController {
  constructor(private readonly aiChatService: AiChatService) {}

  @Post('message')
  async sendMessage(@Body() chatDto: ChatMessageDto): Promise<ChatResponseDto> {
    const response = await this.aiChatService.chat(
      // @ts-ignore
      chatDto.message,
      chatDto.sessionId,
    );

    return {
      response,
      sessionId: chatDto.sessionId,
      timestamp: new Date(),
    };
  }

  @Get('history/:sessionId')
  async getHistory(@Param('sessionId') sessionId: string) {
    return await this.aiChatService.getConversationHistory(sessionId);
  }

  @Delete('session/:sessionId')
  async clearSession(@Param('sessionId') sessionId: string) {
    this.aiChatService.clearSession(sessionId);
    return { message: 'Session cleared successfully' };
  }

  @Get('health')
  healthCheck() {
    return { status: 'AI Chat service is running' };
  }
}
