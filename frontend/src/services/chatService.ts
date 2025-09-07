import axios from 'axios';
import { ChatRequest, ChatResponse } from '../types/chat.types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

const chatAPI = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // Increased to 2 minutes for complex queries
  headers: {
    'Content-Type': 'application/json',
  },
});

export const chatService = {
  sendMessage: async (request: ChatRequest): Promise<ChatResponse> => {
    try {
      console.log('Sending request:', request);
      const response = await chatAPI.post('/ai-chat/message', request);
      console.log('Raw response:', response);
      console.log('Response data:', response.data);
      console.log('Response status:', response.status);
      
      // Validate response structure
      if (!response.data) {
        throw new Error('No data in response');
      }
      
      if (typeof response.data.response !== 'string') {
        console.error('Invalid response format - response field is not a string:', typeof response.data.response);
        throw new Error(`Invalid response format: response field is ${typeof response.data.response}, expected string`);
      }
      
      return response.data;
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
        console.error('Response headers:', error.response.headers);
      } else if (error.request) {
        console.error('No response received:', error.request);
      } else {
        console.error('Error setting up request:', error.message);
      }
      throw error;
    }
  },

  clearSession: async (sessionId: string): Promise<void> => {
    try {
      await chatAPI.delete(`/ai-chat/session/${sessionId}`);
    } catch (error) {
      console.error('Error clearing session:', error);
      throw error;
    }
  },
};