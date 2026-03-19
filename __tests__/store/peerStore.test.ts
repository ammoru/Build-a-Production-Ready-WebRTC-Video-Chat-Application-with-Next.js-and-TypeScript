import { renderHook, act } from '@testing-library/react';
import { usePeerStore } from '@/store/peerStore';

describe('usePeerStore', () => {
  beforeEach(() => {
    // Reset store state between tests
    const { result } = renderHook(() => usePeerStore());
    act(() => {
      result.current.clearPeers();
    });
  });

  test('should initialize with empty peers', () => {
    const { result } = renderHook(() => usePeerStore());
    expect(result.current.getPeerList()).toHaveLength(0);
  });

  test('should add a peer', () => {
    const { result } = renderHook(() => usePeerStore());
    const peerId = 'socket-123';
    const peer = {
      socketId: peerId,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOff: false,
    };

    act(() => {
      result.current.addPeer(peerId, peer);
    });

    expect(result.current.getPeerList()).toHaveLength(1);
    expect(result.current.getPeer(peerId)).toEqual(peer);
  });

  test('should remove a peer', () => {
    const { result } = renderHook(() => usePeerStore());
    const peerId = 'socket-123';
    const peer = {
      socketId: peerId,
      joinedAt: Date.now(),
    };

    act(() => {
      result.current.addPeer(peerId, peer);
    });

    expect(result.current.getPeerList()).toHaveLength(1);

    act(() => {
      result.current.removePeer(peerId);
    });

    expect(result.current.getPeerList()).toHaveLength(0);
  });

  test('should update peer state', () => {
    const { result } = renderHook(() => usePeerStore());
    const peerId = 'socket-123';
    const peer = {
      socketId: peerId,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOff: false,
    };

    act(() => {
      result.current.addPeer(peerId, peer);
    });

    act(() => {
      result.current.updatePeerState(peerId, { isMuted: true });
    });

    const updated = result.current.getPeer(peerId);
    expect(updated?.isMuted).toBe(true);
    expect(updated?.isCameraOff).toBe(false);
  });

  test('should clear all peers', () => {
    const { result } = renderHook(() => usePeerStore());

    act(() => {
      result.current.addPeer('peer-1', {
        socketId: 'peer-1',
        joinedAt: Date.now(),
      });
      result.current.addPeer('peer-2', {
        socketId: 'peer-2',
        joinedAt: Date.now(),
      });
    });

    expect(result.current.getPeerList()).toHaveLength(2);

    act(() => {
      result.current.clearPeers();
    });

    expect(result.current.getPeerList()).toHaveLength(0);
  });
});
