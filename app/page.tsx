'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const router = useRouter();

  const generateRoomId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }

    // Fallback for environments without crypto.randomUUID
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  };

  const handleCreateRoom = () => {
    const newRoomId = generateRoomId();
    router.push(`/room/${newRoomId}`);
  };

  const handleJoinRoom = () => {
    if (roomId.trim()) {
      router.push(`/room/${roomId.trim()}`);
    }
  };

  return (
    <main className="home-shell mesh-grid min-h-screen">
      <div className="home-grid">
        <section className="home-hero rise-in">
          <p className="section-kicker">
            Real-time Collaboration
          </p>
          <h1 className="home-title headline-glow font-semibold text-[var(--text)]">
            MeshMeet
            <span className="block text-[var(--accent-2)]">Video rooms without friction</span>
          </h1>
          <p className="home-subtitle text-[var(--muted)]">
            Launch secure peer-to-peer calls in seconds with live chat, instant device controls,
            and support for up to four participants.
          </p>
          <div className="home-stats">
            <article className="surface-card p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Latency</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--text)]">Low</p>
            </article>
            <article className="surface-card p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Participants</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--text)]">Up to 4</p>
            </article>
            <article className="surface-card p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Setup</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--text)]">Instant</p>
            </article>
          </div>
        </section>

        <section className="fade-in lg:justify-self-end">
          <div className="home-panel glass-panel">
            <div className="mb-7 space-y-2">
              <h2 className="text-[1.9rem] font-semibold leading-tight text-[var(--text)] md:text-[2.2rem]">Start or Join a Room</h2>
              <p className="text-base leading-relaxed text-[var(--muted)]">
                Use a generated room token or paste one to join an existing call.
              </p>
            </div>

            <div className="space-y-5">
              <button
                onClick={handleCreateRoom}
                className="btn-primary home-cta px-6"
              >
                Start New Call
              </button>

              <div className="relative flex items-center">
                <div className="h-px flex-1 bg-[var(--line)]" />
                <span className="px-3 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">or</span>
                <div className="h-px flex-1 bg-[var(--line)]" />
              </div>

              <div className="space-y-3">
                <label htmlFor="room-id" className="text-base font-medium text-[var(--muted)]">
                  Room ID
                </label>
                <input
                  id="room-id"
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleJoinRoom();
                    }
                  }}
                  placeholder="Enter room ID"
                  className="ui-input home-input"
                />

                <button
                  onClick={handleJoinRoom}
                  disabled={!roomId.trim()}
                  className="btn-secondary home-cta px-6 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Join Call
                </button>
              </div>
            </div>

            <div className="surface-card mt-7 p-4">
              <p className="mb-2 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Included</p>
              <ul className="home-feature-list text-[var(--text)]">
                <li className="flex items-center gap-2"><span className="text-[var(--accent-2)]">●</span>Peer-to-peer video and audio streaming</li>
                <li className="flex items-center gap-2"><span className="text-[var(--accent-2)]">●</span>In-room chat for quick coordination</li>
                <li className="flex items-center gap-2"><span className="text-[var(--accent-2)]">●</span>Live controls for mic, camera, and hangup</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
