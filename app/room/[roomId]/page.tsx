'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import useSignaling from '@/hooks/useSignaling';
import useUserMedia from '@/hooks/useUserMedia';
import useWebRTC from '@/hooks/useWebRTC';
import { useMediaStore } from '@/store/mediaStore';
import { useConnectionStore } from '@/store/connectionStore';
import { useChatStore } from '@/store/chatStore';
import { usePeerStore } from '@/store/peerStore';
import { VideoContainer } from '@/components/VideoContainer';
import { ControlPanel } from '@/components/ControlPanel';
import { StatusIndicator } from '@/components/StatusIndicator';
import { ChatPanel } from '@/components/ChatPanel';
import {
  ChatMessagePayload,
  PeerJoinedPayload,
  RoomFullPayload,
} from '@/lib/types/index';

interface OfferEventPayload {
  from: string;
  offer: RTCSessionDescriptionInit;
}

interface AnswerEventPayload {
  from: string;
  answer: RTCSessionDescriptionInit;
}

interface IceCandidateEventPayload {
  from: string;
  candidate: RTCIceCandidate | null;
}

interface PeerDisconnectedEventPayload {
  peerId: string;
}

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomParam = params.roomId;
  const roomId = Array.isArray(roomParam) ? roomParam[0] : roomParam || '';
  const peerConnectionStatesRef = useRef<Map<string, RTCPeerConnectionState>>(
    new Map()
  );

  // Hooks
  const signaling = useSignaling(roomId);
  const userMedia = useUserMedia();
  const handleRemoteStream = useCallback((peerId: string, stream: MediaStream) => {
    console.log('[RoomPage] Remote stream received from', peerId);
    useMediaStore.getState().addRemoteStream(peerId, stream);
  }, []);

  const waitForLocalStream = useCallback(async () => {
    if (useMediaStore.getState().localStream) {
      return true;
    }

    const timeoutMs = 8000;
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (useMediaStore.getState().localStream) {
        return true;
      }
    }

    return false;
  }, []);

  const handleConnectionStateChange = useCallback(
    (peerId: string, state: { connectionState: RTCPeerConnectionState }) => {
      console.log(
        `[RoomPage] Connection state change for ${peerId}:`,
        state.connectionState
      );

      peerConnectionStatesRef.current.set(peerId, state.connectionState);

      const connectedCount = Array.from(
        peerConnectionStatesRef.current.values()
      ).filter((connectionState) => connectionState === 'connected').length;

      const connectionStore = useConnectionStore.getState();

      if (connectedCount > 0) {
        if (connectionStore.status !== 'connected') {
          connectionStore.setStatus('connected');
        }
        if (connectionStore.connectedPeerCount !== connectedCount) {
          connectionStore.setConnectedPeerCount(connectedCount);
        }
      } else {
        if (connectionStore.status !== 'waiting') {
          connectionStore.setStatus('waiting');
        }
        if (connectionStore.connectedPeerCount !== 0) {
          connectionStore.setConnectedPeerCount(0);
        }
      }
    },
    []
  );

  const handleIceCandidate = useCallback(
    (peerId: string, candidate: RTCIceCandidate | null) => {
      signaling.emit('ice-candidate', {
        from: signaling.getSocketId(),
        to: peerId,
        candidate,
      });
    },
    [signaling]
  );

  const webRTC = useWebRTC(
    handleRemoteStream,
    handleConnectionStateChange,
    handleIceCandidate
  );

  const {
    addLocalStream,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    closePeerConnection,
    closeAllConnections,
  } = webRTC;

  // Set local stream in media store
  useEffect(() => {
    if (userMedia.localStream) {
      useMediaStore.getState().setLocalStream(userMedia.localStream);
      addLocalStream(userMedia.localStream);
    }
  }, [userMedia.localStream, addLocalStream]);

  // Set up signaling event listeners
  useEffect(() => {
    if (!signaling.isReady) return;

    console.log('[RoomPage] Setting up signaling listeners');

    /**
     * Event: peers-in-room
     * Receive list of existing peers on join
     */
    const unsubscribePeersInRoom = signaling.on(
      'peers-in-room',
      async (payload: PeerJoinedPayload) => {
        console.log('[RoomPage] Got existing peers:', payload.existingPeers);

        const { existingPeers } = payload;

        if (existingPeers.length > 0) {
          const hasLocalStream = await waitForLocalStream();
          if (!hasLocalStream) {
            console.warn('[RoomPage] Local stream not ready, skipping initial offers');
            return;
          }

          useConnectionStore.getState().setStatus('connecting');

          // Create offers to all existing peers
          for (const peerId of existingPeers) {
            try {
              console.log('[RoomPage] Creating offer to', peerId);

              const offer = await createOffer(peerId);

              // Send offer through signaling
              signaling.emit('offer', {
                from: signaling.getSocketId(),
                to: peerId,
                offer,
              });
            } catch (error) {
              console.error('[RoomPage] Error creating offer:', error);
            }
          }
        }
      }
    );

    /**
     * Event: peer-joined
     * When a new peer joins,  create offer to them
     */
    const unsubscribePeerJoined = signaling.on(
      'peer-joined',
      async (payload: PeerJoinedPayload) => {
        const { peerId } = payload;
        const localSocketId = signaling.getSocketId();

        console.log('[RoomPage] New peer joined:', peerId);

        if (!peerId || !localSocketId) {
          return;
        }

        // Deterministic offerer election avoids glare and guarantees one side offers.
        const shouldCreateOffer = localSocketId < peerId;
        if (shouldCreateOffer) {
          const hasLocalStream = await waitForLocalStream();
          if (!hasLocalStream) {
            console.warn('[RoomPage] Local stream not ready, skipping peer-joined offer');
            return;
          }

          try {
            const offer = await createOffer(peerId);

            signaling.emit('offer', {
              from: localSocketId,
              to: peerId,
              offer,
            });
          } catch (error) {
            console.error('[RoomPage] Error creating offer for new peer:', error);
          }
        } else {
          useConnectionStore.getState().setStatus('connecting');
        }
      }
    );

    /**
     * Event: offer
     * Receive offer from peer, create answer
     */
    const unsubscribeOffer = signaling.on('offer', async (payload) => {
      const { from, offer } = payload as OfferEventPayload;

      if (!from || !offer) {
        return;
      }

      console.log('[RoomPage] Received offer from', from);

      try {
        const hasLocalStream = await waitForLocalStream();
        if (!hasLocalStream) {
          console.warn('[RoomPage] Local stream not ready, skipping answer creation');
          return;
        }

        const answer = await createAnswer(from, offer);

        signaling.emit('answer', {
          from: signaling.getSocketId(),
          to: from,
          answer,
        });
      } catch (error) {
        console.error('[RoomPage] Error creating answer:', error);
      }
    });

    /**
     * Event: answer
     * Receive answer from peer
     */
    const unsubscribeAnswer = signaling.on('answer', async (payload) => {
      const { from, answer } = payload as AnswerEventPayload;

      if (!from || !answer) {
        return;
      }

      console.log('[RoomPage] Received answer from', from);

      try {
        await handleAnswer(from, answer);
      } catch (error) {
        console.error('[RoomPage] Error handling answer:', error);
      }
    });

    /**
     * Event: ice-candidate
     * Receive ICE candidate from peer
     */
    const unsubscribeIceCandidate = signaling.on(
      'ice-candidate',
      async (payload) => {
        const { from, candidate } = payload as IceCandidateEventPayload;

        if (!from) {
          return;
        }

        try {
          await addIceCandidate(from, candidate);
        } catch (error) {
          console.error('[RoomPage] Error adding ICE candidate:', error);
        }
      }
    );

    /**
     * Event: peer-disconnected
     * When a peer disconnects, close their connection
     */
    const unsubscribePeerDisconnected = signaling.on(
      'peer-disconnected',
      (payload) => {
        const { peerId } = payload as PeerDisconnectedEventPayload;

        if (!peerId) {
          return;
        }

        console.log('[RoomPage] Peer disconnected:', peerId);

        closePeerConnection(peerId);
        useMediaStore.getState().removeRemoteStream(peerId);

        // Update connection count
        peerConnectionStatesRef.current.delete(peerId);

        const connectedCount = Array.from(
          peerConnectionStatesRef.current.values()
        ).filter((connectionState) => connectionState === 'connected').length;

        if (connectedCount === 0) {
          const connectionStore = useConnectionStore.getState();
          if (connectionStore.status !== 'waiting') {
            connectionStore.setStatus('waiting');
          }
          if (connectionStore.connectedPeerCount !== 0) {
            connectionStore.setConnectedPeerCount(0);
          }
        } else {
          const connectionStore = useConnectionStore.getState();
          if (connectionStore.connectedPeerCount !== connectedCount) {
            connectionStore.setConnectedPeerCount(connectedCount);
          }
        }
      }
    );

    /**
     * Event: receive-message
     * Receive chat message from another peer
     */
    const unsubscribeReceiveMessage = signaling.on(
      'receive-message',
      (payload: ChatMessagePayload) => {
        console.log('[RoomPage] Received message from', payload.senderId);

        // Avoid duplicate local messages when server echoes to sender.
        if (payload.senderId === signaling.getSocketId()) {
          return;
        }

        useChatStore.getState().addMessage({
          senderId: payload.senderId,
          senderName: payload.senderName,
          text: payload.text,
          timestamp: payload.timestamp,
          isLocalUser: payload.senderId === signaling.getSocketId(),
        });
      }
    );

    const unsubscribeRoomFull = signaling.on(
      'room-full',
      (payload: RoomFullPayload) => {
        console.warn('[RoomPage] Room is full:', payload);
        userMedia.stopStream();
        useMediaStore.getState().clearRemoteStreams();
        useChatStore.getState().clearMessages();
        peerConnectionStatesRef.current.clear();
        window.alert(
          `Room is full. Maximum ${payload.maxParticipants} participants are allowed.`
        );
        router.push('/');
      }
    );

    // Cleanup
    return () => {
      unsubscribePeersInRoom?.();
      unsubscribePeerJoined?.();
      unsubscribeOffer?.();
      unsubscribeAnswer?.();
      unsubscribeIceCandidate?.();
      unsubscribePeerDisconnected?.();
      unsubscribeReceiveMessage?.();
      unsubscribeRoomFull?.();
    };
  }, [
    signaling,
    createOffer,
    createAnswer,
    handleAnswer,
    addIceCandidate,
    closePeerConnection,
    router,
    userMedia,
    waitForLocalStream,
  ]);

  /**
   * Handle media state changes (mute, camera toggle)
   */
  const handleMicToggle = (muted: boolean) => {
    useMediaStore.getState().setAudioMuted(muted);
    signaling.emit('media-state', {
      peerId: signaling.getSocketId(),
      isMuted: muted,
    });
  };

  const handleCameraToggle = (cameraOff: boolean) => {
    useMediaStore.getState().setVideoEnabled(!cameraOff);
    signaling.emit('media-state', {
      peerId: signaling.getSocketId(),
      isCameraOff: cameraOff,
    });
  };

  /**
   * Handle hangup
   */
  const handleHangup = () => {
    console.log('[RoomPage] Hanging up');

    // Close all connections
    closeAllConnections();

    // Stop media
    userMedia.stopStream();

    // Clear stores
    useMediaStore.getState().clearRemoteStreams();
    usePeerStore.getState().clearPeers();
    useChatStore.getState().clearMessages();
    peerConnectionStatesRef.current.clear();

    // Disconnect socket
    // Disconnecting is handled by signaling hook cleanup lifecycle.
  };

  /**
   * Handle sending chat message
   */
  const handleSendMessage = (text: string) => {
    const socketId = signaling.getSocketId();
    if (!socketId) return;

    const message: ChatMessagePayload = {
      senderId: socketId,
      senderName: socketId.substring(0, 8),
      text,
      timestamp: Date.now(),
    };

    // Add to local store
    useChatStore.getState().addMessage({
      ...message,
      isLocalUser: true,
    });

    // Send through signaling
    signaling.emit('send-message', message);
  };

  return (
    <div className="call-room-shell mesh-grid">
      <div className="call-room-bg call-room-bg-one" />
      <div className="call-room-bg call-room-bg-two" />

      {/* Status */}
      <div className="call-room-top">
        <StatusIndicator roomId={roomId} />
      </div>

      {/* Main Content */}
      <div className="call-room-content">
        {/* Video Container */}
        <div className="call-room-stage">
          <VideoContainer
            localStream={userMedia.localStream}
            isLoading={userMedia.isLoading}
          />
        </div>

        {/* Chat Panel */}
        <div className="call-room-side">
          <ChatPanel onSendMessage={handleSendMessage} />
        </div>
      </div>

      {/* Control Panel */}
      <div className="call-room-controls">
        <ControlPanel
          onMicToggle={handleMicToggle}
          onCameraToggle={handleCameraToggle}
          onHangup={handleHangup}
          getAudioTracks={userMedia.getAudioTracks}
          getVideoTracks={userMedia.getVideoTracks}
          roomId={roomId}
        />
      </div>
    </div>
  );
}
