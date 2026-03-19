'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { getUserMediaConstraints } from '@/lib/webrtcConfig';

interface UseUserMediaReturn {
  localStream: MediaStream | null;
  isLoading: boolean;
  error: Error | null;
  muteAudio: () => void;
  unmuteAudio: () => void;
  toggleVideo: (enabled: boolean) => void;
  stopStream: () => void;
  getAudioTracks: () => MediaStreamTrack[];
  getVideoTracks: () => MediaStreamTrack[];
}

/**
 * useUserMedia Hook
 * Manages camera/microphone access and local media stream
 */
export const useUserMedia = (): UseUserMediaReturn => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Request user media on mount
  useEffect(() => {
    const requestMedia = async () => {
      try {
        console.log('[useUserMedia] Requesting user media...');
        setIsLoading(true);
        setError(null);

        const stream = await navigator.mediaDevices.getUserMedia(
          getUserMediaConstraints
        );

        console.log('[useUserMedia] Got media stream:', stream.id);
        streamRef.current = stream;
        setLocalStream(stream);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        console.error('[useUserMedia] Error requesting media:', error);
        setError(error);
      } finally {
        setIsLoading(false);
      }
    };

    requestMedia();

    // Cleanup on unmount
    return () => {
      if (streamRef.current) {
        console.log('[useUserMedia] Stopping all tracks');
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  /**
   * Mute audio track
   */
  const muteAudio = useCallback(() => {
    if (streamRef.current) {
      const audioTracks = streamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = false;
      });
      console.log('[useUserMedia] Audio muted');
    }
  }, []);

  /**
   * Unmute audio track
   */
  const unmuteAudio = useCallback(() => {
    if (streamRef.current) {
      const audioTracks = streamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = true;
      });
      console.log('[useUserMedia] Audio unmuted');
    }
  }, []);

  /**
   * Toggle video track
   */
  const toggleVideo = useCallback((enabled: boolean) => {
    if (streamRef.current) {
      const videoTracks = streamRef.current.getVideoTracks();
      videoTracks.forEach((track) => {
        track.enabled = enabled;
      });
      console.log(`[useUserMedia] Video ${enabled ? 'enabled' : 'disabled'}`);
    }
  }, []);

  /**
   * Stop all tracks
   */
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      console.log('[useUserMedia] Stopping stream');
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  /**
   * Get audio tracks
   */
  const getAudioTracks = useCallback(() => {
    return streamRef.current?.getAudioTracks() || [];
  }, []);

  /**
   * Get video tracks
   */
  const getVideoTracks = useCallback(() => {
    return streamRef.current?.getVideoTracks() || [];
  }, []);

  return {
    localStream,
    isLoading,
    error,
    muteAudio,
    unmuteAudio,
    toggleVideo,
    stopStream,
    getAudioTracks,
    getVideoTracks,
  };
};

export default useUserMedia;
