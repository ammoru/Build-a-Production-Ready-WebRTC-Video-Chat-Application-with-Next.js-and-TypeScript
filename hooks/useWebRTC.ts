'use client';

import { useRef, useCallback, useEffect } from 'react';
import { rtcPeerConnectionConfig, rtcOfferOptions } from '@/lib/webrtcConfig';

interface PeerConnectionState {
  connectionState: RTCPeerConnectionState;
  iceConnectionState: RTCIceConnectionState;
  signalingState: RTCSignalingState;
}

export interface UseWebRTCReturn {
  addLocalStream: (stream: MediaStream) => void;
  createPeerConnection: (peerId: string) => RTCPeerConnection;
  createOffer: (peerId: string) => Promise<RTCSessionDescriptionInit>;
  createAnswer: (peerId: string, offer: RTCSessionDescriptionInit) => Promise<RTCSessionDescriptionInit>;
  handleAnswer: (peerId: string, answer: RTCSessionDescriptionInit) => Promise<void>;
  addIceCandidate: (
    peerId: string,
    candidate: RTCIceCandidate | null
  ) => Promise<void>;
  closePeerConnection: (peerId: string) => void;
  closeAllConnections: () => void;
}

/**
 * useWebRTC Hook
 * Manages WebRTC peer connections, offers, answers, and ICE candidates
 */
export const useWebRTC = (
  onRemoteStream?: (peerId: string, stream: MediaStream) => void,
  onConnectionStateChange?: (peerId: string, state: PeerConnectionState) => void,
  onIceCandidate?: (peerId: string, candidate: RTCIceCandidate | null) => void
): UseWebRTCReturn => {
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(
    new Map()
  );
  const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const connectionStatesRef = useRef<Map<string, PeerConnectionState>>(
    new Map()
  );
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceCandidatesRef = useRef<Map<string, RTCIceCandidate[]>>(
    new Map()
  );

  const flushPendingIceCandidates = useCallback(async (peerId: string) => {
    const pc = peerConnectionsRef.current.get(peerId);
    if (!pc || !pc.remoteDescription) {
      return;
    }

    const pending = pendingIceCandidatesRef.current.get(peerId) || [];
    if (pending.length === 0) {
      return;
    }

    for (const candidate of pending) {
      try {
        await pc.addIceCandidate(candidate);
      } catch (error) {
        console.error('[useWebRTC] Error flushing ICE candidate:', error);
      }
    }

    pendingIceCandidatesRef.current.delete(peerId);
  }, []);

  /**
   * Close a specific peer connection
   */
  const closePeerConnection = useCallback((peerId: string) => {
    const pc = peerConnectionsRef.current.get(peerId);
    if (pc) {
      console.log('[useWebRTC] Closing peer connection for', peerId);
      pc.close();
    }

    peerConnectionsRef.current.delete(peerId);
    remoteStreamsRef.current.delete(peerId);
    connectionStatesRef.current.delete(peerId);
    pendingIceCandidatesRef.current.delete(peerId);
  }, []);

  /**
   * Add local stream to all existing peer connections
   */
  const addLocalStream = useCallback((stream: MediaStream) => {
    console.log('[useWebRTC] Adding local stream to existing connections');
    localStreamRef.current = stream;

    peerConnectionsRef.current.forEach((pc) => {
      // Remove existing local tracks
      pc.getSenders().forEach((sender) => {
        if (sender.track) {
          pc.removeTrack(sender);
        }
      });

      // Add new local tracks
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });
    });
  }, []);

  /**
   * Create RTCPeerConnection for a peer
   */
  const createPeerConnection = useCallback(
    (peerId: string): RTCPeerConnection => {
      if (peerConnectionsRef.current.has(peerId)) {
        console.log('[useWebRTC] Peer connection already exists for', peerId);
        return peerConnectionsRef.current.get(peerId)!;
      }

      console.log('[useWebRTC] Creating peer connection for', peerId);

      const pc = new RTCPeerConnection(rtcPeerConnectionConfig);

      // Add local stream tracks
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      /**
       * Handle ICE candidates
       */
      pc.onicecandidate = (event: RTCPeerConnectionIceEvent) => {
        if (event.candidate) {
          console.log('[useWebRTC] New ICE candidate for', peerId);
          onIceCandidate?.(peerId, event.candidate);
        } else {
          console.log('[useWebRTC] ICE candidate gathering complete for', peerId);
          onIceCandidate?.(peerId, null);
        }
      };

      /**
       * Handle ICE connection state changes
       */
      pc.oniceconnectionstatechange = () => {
        console.log(
          `[useWebRTC] ICE connection state for ${peerId}: ${pc.iceConnectionState}`
        );
      };

      /**
       * Handle connection state changes
       */
      pc.onconnectionstatechange = () => {
        console.log(
          `[useWebRTC] Connection state for ${peerId}: ${pc.connectionState}`
        );

        const state: PeerConnectionState = {
          connectionState: pc.connectionState,
          iceConnectionState: pc.iceConnectionState,
          signalingState: pc.signalingState,
        };

        connectionStatesRef.current.set(peerId, state);
        onConnectionStateChange?.(peerId, state);

        // Handle failed/disconnected states
        if (
          pc.connectionState === 'failed' ||
          pc.connectionState === 'disconnected'
        ) {
          console.log(`[useWebRTC] Closing failed connection for ${peerId}`);
          closePeerConnection(peerId);
        }
      };

      /**
       * Handle remote tracks
       */
      pc.ontrack = (event: RTCTrackEvent) => {
        console.log('[useWebRTC] Received remote track from', peerId);

        const { streams } = event;
        if (streams && streams.length > 0) {
          const remoteStream = streams[0];
          remoteStreamsRef.current.set(peerId, remoteStream);
          onRemoteStream?.(peerId, remoteStream);
        }
      };

      /**
       * Handle renegotiation needed
       */
      pc.onnegotiationneeded = async () => {
        console.log('[useWebRTC] Negotiation needed for', peerId);
        // Handled by explicit offer/answer creation
      };

      peerConnectionsRef.current.set(peerId, pc);
      connectionStatesRef.current.set(peerId, {
        connectionState: 'new',
        iceConnectionState: 'new',
        signalingState: 'stable',
      });

      return pc;
    },
    [closePeerConnection, onConnectionStateChange, onIceCandidate, onRemoteStream]
  );

  /**
   * Create offer for a peer
   */
  const createOffer = useCallback(async (peerId: string) => {
    try {
      const pc = createPeerConnection(peerId);

      console.log('[useWebRTC] Creating offer for', peerId);
      const offer = await pc.createOffer(rtcOfferOptions);

      await pc.setLocalDescription(offer);

      // Update state
      const state: PeerConnectionState = {
        connectionState: pc.connectionState,
        iceConnectionState: pc.iceConnectionState,
        signalingState: pc.signalingState,
      };
      connectionStatesRef.current.set(peerId, state);
      onConnectionStateChange?.(peerId, state);

      return offer;
    } catch (error) {
      console.error('[useWebRTC] Error creating offer:', error);
      throw error;
    }
  }, [createPeerConnection, onConnectionStateChange]);

  /**
   * Create answer for an offer
   */
  const createAnswer = useCallback(
    async (peerId: string, offer: RTCSessionDescriptionInit) => {
      try {
        const pc = createPeerConnection(peerId);

        console.log('[useWebRTC] Creating answer for', peerId);

        // Set remote description (the offer)
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingIceCandidates(peerId);

        // Create answer
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        // Update state
        const state: PeerConnectionState = {
          connectionState: pc.connectionState,
          iceConnectionState: pc.iceConnectionState,
          signalingState: pc.signalingState,
        };
        connectionStatesRef.current.set(peerId, state);
        onConnectionStateChange?.(peerId, state);

        return answer;
      } catch (error) {
        console.error('[useWebRTC] Error creating answer:', error);
        throw error;
      }
    },
    [createPeerConnection, flushPendingIceCandidates, onConnectionStateChange]
  );

  /**
   * Handle incoming answer
   */
  const handleAnswer = useCallback(
    async (peerId: string, answer: RTCSessionDescriptionInit) => {
      try {
        const pc = peerConnectionsRef.current.get(peerId);
        if (!pc) {
          console.error('[useWebRTC] No peer connection found for', peerId);
          return;
        }

        console.log('[useWebRTC] Setting remote answer for', peerId);

        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushPendingIceCandidates(peerId);

        // Update state
        const state: PeerConnectionState = {
          connectionState: pc.connectionState,
          iceConnectionState: pc.iceConnectionState,
          signalingState: pc.signalingState,
        };
        connectionStatesRef.current.set(peerId, state);
        onConnectionStateChange?.(peerId, state);
      } catch (error) {
        console.error('[useWebRTC] Error handling answer:', error);
        throw error;
      }
    },
    [flushPendingIceCandidates, onConnectionStateChange]
  );

  /**
   * Add ICE candidate
   */
  const addIceCandidate = useCallback(
    async (peerId: string, candidate: RTCIceCandidate | null) => {
      try {
        const pc = peerConnectionsRef.current.get(peerId);
        if (!pc) {
          if (candidate) {
            const queued = pendingIceCandidatesRef.current.get(peerId) || [];
            queued.push(candidate);
            pendingIceCandidatesRef.current.set(peerId, queued);
          }
          return;
        }

        if (candidate) {
          if (!pc.remoteDescription) {
            const queued = pendingIceCandidatesRef.current.get(peerId) || [];
            queued.push(candidate);
            pendingIceCandidatesRef.current.set(peerId, queued);
            return;
          }

          console.log('[useWebRTC] Adding ICE candidate for', peerId);
          await pc.addIceCandidate(candidate);
        }
      } catch (error) {
        console.error('[useWebRTC] Error adding ICE candidate:', error);
        // Don't throw - candidate addition failures are not fatal
      }
    },
    []
  );

  /**
   * Close all peer connections
   */
  const closeAllConnections = useCallback(() => {
    console.log('[useWebRTC] Closing all peer connections');

    peerConnectionsRef.current.forEach((pc) => {
      pc.close();
    });

    peerConnectionsRef.current.clear();
    remoteStreamsRef.current.clear();
    connectionStatesRef.current.clear();
    pendingIceCandidatesRef.current.clear();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      closeAllConnections();
    };
  }, [closeAllConnections]);

  return {
    addLocalStream,
    createPeerConnection,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    closePeerConnection,
    closeAllConnections,
  };
};

export default useWebRTC;
