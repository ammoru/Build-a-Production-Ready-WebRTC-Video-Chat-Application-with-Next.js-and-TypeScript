'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useChatStore } from '@/store/chatStore';

interface ChatPanelProps {
  onSendMessage: (text: string) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ onSendMessage }) => {
  const [newMessage, setNewMessage] = useState('');
  const messages = useChatStore((state) => state.messages);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage(newMessage.trim());
      setNewMessage('');
    }
  };

  return (
    <aside className="call-chat">
      {/* Chat Header */}
      <div className="call-chat-head">
        <h3 className="call-chat-title">CHAT</h3>
        <span className="call-live-pill">
          Live
        </span>
      </div>

      {/* Messages */}
      <div
        data-test-id="chat-log"
        className="call-chat-log soft-scrollbar"
      >
        {messages.length === 0 ? (
          <div className="call-chat-empty">
            No messages yet
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              data-test-id="chat-message"
              className={`call-chat-item ${
                msg.isLocalUser ? 'me' : 'peer'
              }`}
            >
              <div className="call-chat-sender">
                {msg.senderName}
              </div>
              <div
                className={`call-chat-bubble ${
                  msg.isLocalUser
                    ? 'me'
                    : 'peer'
                }`}
              >
                {msg.text}
              </div>
              <div className="call-chat-time">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="call-chat-form"
      >
        <input
          type="text"
          data-test-id="chat-input"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          className="ui-input call-chat-input"
        />
        <button
          data-test-id="chat-submit"
          type="submit"
          disabled={!newMessage.trim()}
          className="btn-primary call-chat-send disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </aside>
  );
};

export default ChatPanel;
