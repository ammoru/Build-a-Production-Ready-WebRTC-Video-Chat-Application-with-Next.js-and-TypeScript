'use client';

import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';

/**
 * useSignaling Hook
 * Manages WebSocket connection and signaling events
 */
export const useSignaling = (roomId: string) => {
  const socketRef = useRef<Socket | null>(null);
  const isConnectedRef = useRef(false);
  const [isReady, setIsReady] = useState(false);

  // Initialize socket connection
  useEffect(() => {
    if (!roomId) return;

    console.log(`[useSignaling] Initializing socket for room: ${roomId}`);

    // Connect to the signaling server
    const socket = io({
      path: '/socket.io',
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log(`[useSignaling] Connected with socket ID: ${socket.id}`);
      isConnectedRef.current = true;
      setIsReady(true);

      // Send join-room event
      socket.emit('join-room', { roomId });
    });

    socket.on('disconnect', () => {
      console.log('[useSignaling] Disconnected from server');
      isConnectedRef.current = false;
      setIsReady(false);
    });

    socket.on('connect_error', (error: Error) => {
      console.error('[useSignaling] Connection error:', error);
    });

    socket.on('error', (error: Error) => {
      console.error('[useSignaling] Socket error:', error);
    });

    socketRef.current = socket;

    return () => {
      if (socketRef.current) {
        console.log('[useSignaling] Cleaning up socket connection');
        socketRef.current.disconnect();
        isConnectedRef.current = false;
        setIsReady(false);
        socketRef.current = null;
      }
    };
  }, [roomId]);

  /**
   * Emit a signaling event
   */
  const emit = useCallback(
    (event: string, data: unknown) => {
      if (socketRef.current && isConnectedRef.current) {
        socketRef.current.emit(event, data);
      } else {
        console.warn(
          `[useSignaling] Attempted to emit '${event}' but not connected`
        );
      }
    },
    []
  );

  /**
   * Listen for a signaling event
   */
  const on = useCallback(<T = unknown>(event: string, callback: (payload: T) => void) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback);

      // Return unsubscribe function
      return () => {
        if (socketRef.current) {
          socketRef.current.off(event, callback);
        }
      };
    }
    return () => {};
  }, []);

  /**
   * One-time event listener
   */
  const once = useCallback(<T = unknown>(event: string, callback: (payload: T) => void) => {
    if (socketRef.current) {
      socketRef.current.once(event, callback);
    }
  }, []);

  /**
   * Get current socket ID
   */
  const getSocketId = useCallback(() => {
    return socketRef.current?.id || null;
  }, []);

  /**
   * Check if connected
   */
  const isConnected = useCallback(() => {
    return isConnectedRef.current && socketRef.current?.connected;
  }, []);

  return useMemo(
    () => ({
      isReady,
      emit,
      on,
      once,
      getSocketId,
      isConnected,
    }),
    [isReady, emit, on, once, getSocketId, isConnected]
  );
};

export default useSignaling;
