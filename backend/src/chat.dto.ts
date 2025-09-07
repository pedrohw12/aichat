/* eslint-disable @typescript-eslint/no-unsafe-call */
// src/ai-chat/dto/chat.dto.ts
import { IsString, IsNotEmpty } from 'class-validator';

export class ChatMessageDto {
  @IsString()
  @IsNotEmpty()
  message: string | undefined;

  @IsString()
  @IsNotEmpty()
  sessionId: string | undefined;
}

export class ChatResponseDto {
  response: string | undefined;
  sessionId: string | undefined;
  timestamp: Date | undefined;
}
