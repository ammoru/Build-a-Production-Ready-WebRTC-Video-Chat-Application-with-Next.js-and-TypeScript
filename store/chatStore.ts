'use client';

import { create } from 'zustand';

export interface ChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isLocalUser?: boolean;
}

interface ChatStore {
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  clearMessages: () => void;
  getMessages: () => ChatMessage[];
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],

  addMessage: (message: ChatMessage) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  clearMessages: () => {
    set({ messages: [] });
  },

  getMessages: () => {
    return get().messages;
  },
}));

export default useChatStore;
