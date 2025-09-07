import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage as ChatMessageType } from '../../types/chat.types';
import { chatService } from '../../services/chatService';
import ChatMessage from '../ChatMessage/ChatMessage';
import ChatInput from '../ChatInput/ChatInput';
import './ChatContainer.css';

const ChatContainer: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (content: string, sender: 'user' | 'ai'): ChatMessageType => {
    const message: ChatMessageType = {
      id: `${Date.now()}-${Math.random()}`,
      content,
      sender,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, message]);
    return message;
  };

  const handleSendMessage = async (messageContent: string) => {
    addMessage(messageContent, 'user');
    setIsLoading(true);

    try {
      console.log('ChatContainer: Sending message:', messageContent);
      const response = await chatService.sendMessage({
        message: messageContent,
        sessionId,
      });

      console.log('ChatContainer: Received response:', response);
      console.log('ChatContainer: Response.response field:', response.response);
      console.log('ChatContainer: Response.response type:', typeof response.response);

      if (!response.response) {
        throw new Error('Empty response received from server');
      }

      addMessage(response.response, 'ai');
      console.log('ChatContainer: Message added successfully');
    } catch (error: any) {
      console.error('ChatContainer: Error sending message:', error);
      console.error('ChatContainer: Error details:', {
        message: error?.message || 'Unknown error',
        stack: error?.stack || 'No stack trace',
        name: error?.name || 'Unknown error type'
      });
      addMessage('Sorry, I encountered an error. Please try again.', 'ai');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = async () => {
    try {
      await chatService.clearSession(sessionId);
      setMessages([]);
    } catch (error) {
      console.error('Error clearing chat:', error);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>AI Database Assistant</h2>
        <button 
          onClick={handleClearChat} 
          className="clear-chat-button"
          disabled={isLoading}
        >
          Clear Chat
        </button>
      </div>
      
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h3>Welcome to AI Database Assistant!</h3>
            <p>Ask me anything about your database. I can help you query users, analyze data, and more.</p>
            <div className="example-queries">
              <p><strong>Try asking:</strong></p>
              <ul>
                <li>"Show me all users"</li>
                <li>"How many users are there?"</li>
                <li>"List users from New York"</li>
                <li>"What companies do our users work for?"</li>
              </ul>
            </div>
          </div>
        )}
        
        {messages.map(message => (
          <ChatMessage key={message.id} message={message} />
        ))}
        
        {isLoading && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className="typing-text">AI is thinking...</span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      <ChatInput 
        onSendMessage={handleSendMessage}
        disabled={isLoading}
        placeholder="Ask about your database..."
      />
    </div>
  );
};

export default ChatContainer;