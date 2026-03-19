'use client';

import React, { useState } from 'react';
import { useConnectionStore } from '@/store/connectionStore';

interface StatusIndicatorProps {
  roomId?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ roomId }) => {
  const { status, connectedPeerCount } = useConnectionStore();
  const [copied, setCopied] = useState(false);

  const joinCode = roomId || 'unknown';

  const handleCopyJoinCode = async () => {
    if (!roomId) {
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomId);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = roomId;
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
      console.error('[StatusIndicator] Failed to copy room code:', error);
    }
  };

  return (
    <header className="call-status">
      <div className="call-status-room">
        <span className="call-chip">
          Join Code
        </span>
        <span className="call-room-code">
          {joinCode}
        </span>
        <button
          type="button"
          data-test-id="copy-room-code"
          onClick={handleCopyJoinCode}
          className="call-copy-btn"
          disabled={!roomId}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="call-status-pill">
        {/* Status Waiting */}
        {status === 'waiting' && (
          <div data-test-id="status-waiting" className="call-status-state">
            <div className="call-status-dot waiting" />
            <span className="call-status-text">
              Waiting for other participants...
            </span>
          </div>
        )}

        {/* Status Connecting */}
        {status === 'connecting' && (
          <div
            data-test-id="status-connecting"
            className="call-status-state"
          >
            <div className="call-status-dot connecting" />
            <span className="call-status-text">
              Establishing connections...
            </span>
          </div>
        )}

        {/* Status Connected */}
        {status === 'connected' && (
          <div
            data-test-id="status-connected"
            className="call-status-state"
          >
            <div className="call-status-dot connected" />
            <span className="call-status-text">
              Connected with {connectedPeerCount} participant
              {connectedPeerCount !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

    </header>
  );
};

export default StatusIndicator;
