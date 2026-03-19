'use client';

import { create } from 'zustand';

export type ConnectionStatus = 'waiting' | 'connecting' | 'connected';

interface ConnectionStore {
  status: ConnectionStatus;
  connectedPeerCount: number;
  setStatus: (status: ConnectionStatus) => void;
  setConnectedPeerCount: (count: number) => void;
}

export const useConnectionStore = create<ConnectionStore>((set) => ({
  status: 'waiting',
  connectedPeerCount: 0,

  setStatus: (status: ConnectionStatus) => {
    set({ status });
  },

  setConnectedPeerCount: (count: number) => {
    set({ connectedPeerCount: count });
  },
}));

export default useConnectionStore;
