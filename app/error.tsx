'use client';

import { useEffect } from 'react';
import Link from 'next/link';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('[App Error Boundary]', error);
  }, [error]);

  return (
    <main className="mesh-grid flex min-h-screen items-center justify-center px-4 py-10">
      <section className="glass-panel w-full max-w-2xl rounded-3xl p-8 text-center md:p-10">
        <p className="section-kicker mx-auto">
          Runtime Recovery
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-[var(--text)] md:text-4xl">
          Something went wrong on this page
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[var(--muted)]">
          The interface hit an unexpected client-side error. You can retry this
          route or return to the lobby.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={() => reset()}
            className="btn-primary w-auto min-w-[170px] px-6"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="btn-secondary inline-flex w-auto min-w-[170px] items-center justify-center px-6"
          >
            Back to Home
          </Link>
        </div>

        <p className="mt-6 font-mono text-xs text-[var(--muted)]">
          {error.digest ? `Error digest: ${error.digest}` : 'No digest provided'}
        </p>

        <p className="mt-2 break-all font-mono text-xs text-[var(--muted)]">
          {error.message ? `Message: ${error.message}` : 'Message unavailable'}
        </p>

        {error.stack && (
          <details className="surface-card mt-4 p-3 text-left">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Stack Trace
            </summary>
            <pre className="soft-scrollbar mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[11px] text-[var(--muted)]">
              {error.stack}
            </pre>
          </details>
        )}
      </section>
    </main>
  );
}
