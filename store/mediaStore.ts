'use client';

import { create } from 'zustand';

interface MediaStore {
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  audioMuted: boolean;
  videoEnabled: boolean;
  
  setLocalStream: (stream: MediaStream | null) => void;
  addRemoteStream: (peerId: string, stream: MediaStream) => void;
  removeRemoteStream: (peerId: string) => void;
  getRemoteStream: (peerId: string) => MediaStream | undefined;
  getRemoteStreams: () => Array<{ peerId: string; stream: MediaStream }>;
  setAudioMuted: (muted: boolean) => void;
  setVideoEnabled: (enabled: boolean) => void;
  clearRemoteStreams: () => void;
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  localStream: null,
  remoteStreams: new Map(),
  audioMuted: false,
  videoEnabled: true,

  setLocalStream: (stream: MediaStream | null) => {
    set({ localStream: stream });
  },

  addRemoteStream: (peerId: string, stream: MediaStream) => {
    set((state) => {
      const newRemoteStreams = new Map(state.remoteStreams);
      newRemoteStreams.set(peerId, stream);
      return { remoteStreams: newRemoteStreams };
    });
  },

  removeRemoteStream: (peerId: string) => {
    set((state) => {
      const newRemoteStreams = new Map(state.remoteStreams);
      newRemoteStreams.delete(peerId);
      return { remoteStreams: newRemoteStreams };
    });
  },

  getRemoteStream: (peerId: string) => {
    return get().remoteStreams.get(peerId);
  },

  getRemoteStreams: () => {
    const streams: Array<{ peerId: string; stream: MediaStream }> = [];
    get().remoteStreams.forEach((stream, peerId) => {
      streams.push({ peerId, stream });
    });
    return streams;
  },

  setAudioMuted: (muted: boolean) => {
    set({ audioMuted: muted });
  },

  setVideoEnabled: (enabled: boolean) => {
    set({ videoEnabled: enabled });
  },

  clearRemoteStreams: () => {
    set({ remoteStreams: new Map() });
  },
}));

export default useMediaStore;
