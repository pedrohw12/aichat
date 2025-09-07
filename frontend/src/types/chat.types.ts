export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export interface ChatResponse {
  response: string;
  sessionId: string;
  timestamp: string;
}

export interface ChatRequest {
  message: string;
  sessionId?: string;
}