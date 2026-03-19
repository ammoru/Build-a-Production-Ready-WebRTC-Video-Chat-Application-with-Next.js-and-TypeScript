'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useMediaStore } from '@/store/mediaStore';

interface VideoContainerProps {
  localStream: MediaStream | null;
  isLoading: boolean;
}

export const VideoContainer: React.FC<VideoContainerProps> = ({
  localStream,
  isLoading,
}) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteStreamsMap = useMediaStore((state) => state.remoteStreams);
  const remoteStreams = useMemo(
    () =>
      Array.from(remoteStreamsMap.entries()).map(([peerId, stream]) => ({
        peerId,
        stream,
      })),
    [remoteStreamsMap]
  );
  const visibleRemoteStreams = useMemo(
    () => remoteStreams.slice(0, 4),
    [remoteStreams]
  );
  const hiddenRemoteCount = Math.max(0, remoteStreams.length - visibleRemoteStreams.length);

  // Set up local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  const tileCount = remoteStreams.length === 0
    ? 2
    : Math.min(1 + visibleRemoteStreams.length, 5);
  const gridClass = `tiles-${tileCount}`;

  return (
    <div className="call-video-board">
      <div className={`call-video-grid ${gridClass}`}>
        <div className="call-video-card">
          {!localStream && (
            <div className="call-video-empty">
              Camera preview will appear here
            </div>
          )}
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            data-test-id="local-video"
            className="call-video-element"
          />
          <div className="call-video-label">
            You
          </div>
          <div className="call-video-overlay" />
        </div>

        {remoteStreams.length === 0 && (
          <div data-test-id="remote-video-container" className="call-video-card">
            <div className="call-video-empty">
              Waiting for remote participants
            </div>
          </div>
        )}

        {visibleRemoteStreams.map((item) => (
          <RemoteVideo key={item.peerId} peerId={item.peerId} stream={item.stream} />
        ))}

        {hiddenRemoteCount > 0 && (
          <div className="call-video-card call-video-overflow-tile">
            <div className="call-video-empty">
              +{hiddenRemoteCount} more participant{hiddenRemoteCount > 1 ? 's' : ''}
            </div>
          </div>
        )}

        <div className="call-cap-pill">
          {1 + remoteStreams.length}/5 connected
        </div>
      </div>

      {isLoading && (
        <div className="call-video-loader">
          <div className="call-video-loader-card">
            <div className="call-spinner" />
            <p className="text-sm">Requesting camera access...</p>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Remote Video Component
 */
const RemoteVideo: React.FC<{ peerId: string; stream: MediaStream }> = ({
  peerId,
  stream,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="call-video-card">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="call-video-element"
      />
      <div className="call-video-label">
        Peer {peerId.substring(0, 8)}
      </div>
      <div className="call-video-overlay" />
    </div>
  );
};

export default VideoContainer;
