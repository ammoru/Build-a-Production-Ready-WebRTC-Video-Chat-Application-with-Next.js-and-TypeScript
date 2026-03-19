'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ControlPanelProps {
  onMicToggle: (muted: boolean) => void;
  onCameraToggle: (enabled: boolean) => void;
  onHangup: () => void;
  getAudioTracks: () => MediaStreamTrack[];
  getVideoTracks: () => MediaStreamTrack[];
  roomId?: string;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  onMicToggle,
  onCameraToggle,
  onHangup,
  getAudioTracks,
  getVideoTracks,
  roomId,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const handleCopyInvite = async () => {
    if (!roomId) {
      return;
    }

    const inviteUrl = `${window.location.origin}/room/${roomId}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = inviteUrl;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }

      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch (error) {
      console.error('[ControlPanel] Failed to copy invite link:', error);
    }
  };

  const handleMicToggle = () => {
    const audioTracks = getAudioTracks();
    const newMutedState = !isMuted;

    audioTracks.forEach((track) => {
      track.enabled = !newMutedState;
    });

    setIsMuted(newMutedState);
    onMicToggle(newMutedState);
  };

  const handleCameraToggle = () => {
    const videoTracks = getVideoTracks();
    const newCameraState = !isCameraOff;

    videoTracks.forEach((track) => {
      track.enabled = !newCameraState;
    });

    setIsCameraOff(newCameraState);
    onCameraToggle(newCameraState);
  };

  const handleHangup = () => {
    onHangup();
    router.push('/');
  };

  return (
    <div className="call-controls">
      <div className="call-controls-row">
        <button
          data-test-id="copy-invite-button"
          onClick={handleCopyInvite}
          disabled={!roomId}
          className="call-control-btn call-invite-btn"
        >
          <LinkIcon /> {copied ? 'Copied Invite' : 'Copy Invite'}
        </button>

        {/* Mute Mic Button */}
        <button
          data-test-id="mute-mic-button"
          onClick={handleMicToggle}
          className={`call-control-btn ${
            isMuted
              ? 'btn-danger'
              : 'btn-ghost'
          }`}
        >
          {isMuted ? (
            <>
              <MicOffIcon /> Unmute Mic
            </>
          ) : (
            <>
              <MicOnIcon /> Mute Mic
            </>
          )}
        </button>

        {/* Toggle Camera Button */}
        <button
          data-test-id="toggle-camera-button"
          onClick={handleCameraToggle}
          className={`call-control-btn ${
            isCameraOff
              ? 'btn-danger'
              : 'btn-ghost'
          }`}
        >
          {isCameraOff ? (
            <>
              <CameraOffIcon /> Camera Off
            </>
          ) : (
            <>
              <CameraOnIcon /> Camera On
            </>
          )}
        </button>

        {/* Hangup Button */}
        <button
          data-test-id="hangup-button"
          onClick={handleHangup}
          className="call-control-btn btn-danger"
        >
          <HangupIcon /> End Call
        </button>
      </div>
    </div>
  );
};

/**
 * Icon Components (simple SVG icons)
 */

const MicOnIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="9" y="3" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
    <path d="M8 21h8" />
  </svg>
);

const MicOffIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="9" y="3" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
    <path d="M8 21h8" />
    <path d="M4 4l16 16" />
  </svg>
);

const CameraOnIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="7" width="14" height="10" rx="2" />
    <path d="M17 10l4-2v8l-4-2z" />
  </svg>
);

const CameraOffIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="7" width="14" height="10" rx="2" />
    <path d="M17 10l4-2v8l-4-2z" />
    <path d="M3 3l18 18" />
  </svg>
);

const HangupIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 15c1.6-2 4.5-3 8-3s6.4 1 8 3" />
    <path d="M7 15l-1.2 4" />
    <path d="M17 15l1.2 4" />
  </svg>
);

const LinkIcon: React.FC = () => (
  <svg className="call-control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10 13a5 5 0 0 0 7.1 0l2.1-2.1a5 5 0 0 0-7.1-7.1L10.9 5" />
    <path d="M14 11a5 5 0 0 0-7.1 0L4.8 13.1a5 5 0 1 0 7.1 7.1L13.1 19" />
  </svg>
);

export default ControlPanel;
