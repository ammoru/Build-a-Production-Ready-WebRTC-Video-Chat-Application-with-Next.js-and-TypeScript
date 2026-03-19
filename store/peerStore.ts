'use client';

import { create } from 'zustand';

export interface Peer {
  socketId: string;
  joinedAt: number;
  isMuted?: boolean;
  isCameraOff?: boolean;
}

interface PeerStore {
  peers: Map<string, Peer>;
  addPeer: (socketId: string, peer: Peer) => void;
  removePeer: (socketId: string) => void;
  updatePeerState: (
    socketId: string,
    state: { isMuted?: boolean; isCameraOff?: boolean }
  ) => void;
  getPeer: (socketId: string) => Peer | undefined;
  getPeerList: () => Peer[];
  clearPeers: () => void;
}

export const usePeerStore = create<PeerStore>((set, get) => ({
  peers: new Map(),

  addPeer: (socketId: string, peer: Peer) => {
    set((state) => {
      const newPeers = new Map(state.peers);
      newPeers.set(socketId, peer);
      return { peers: newPeers };
    });
  },

  removePeer: (socketId: string) => {
    set((state) => {
      const newPeers = new Map(state.peers);
      newPeers.delete(socketId);
      return { peers: newPeers };
    });
  },

  updatePeerState: (socketId: string, state) => {
    set((store) => {
      const newPeers = new Map(store.peers);
      const peer = newPeers.get(socketId);
      if (peer) {
        newPeers.set(socketId, {
          ...peer,
          ...state,
        });
      }
      return { peers: newPeers };
    });
  },

  getPeer: (socketId: string) => {
    return get().peers.get(socketId);
  },

  getPeerList: () => {
    return Array.from(get().peers.values());
  },

  clearPeers: () => {
    set({ peers: new Map() });
  },
}));

export default usePeerStore;
