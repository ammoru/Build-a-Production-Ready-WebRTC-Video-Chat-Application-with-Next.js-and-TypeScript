'use client';

import Link from 'next/link';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body>
        <main className="mesh-grid flex min-h-screen items-center justify-center px-4 py-10">
          <section className="glass-panel w-full max-w-2xl rounded-3xl p-8 text-center md:p-10">
            <p className="section-kicker mx-auto">
              Global Failure
            </p>
            <h1 className="mt-4 text-3xl font-semibold text-[var(--text)] md:text-4xl">
              Application could not render
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[var(--muted)]">
              A global client-side exception was thrown. Use recovery to reload
              state or go back to the lobby.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={() => reset()}
                className="btn-primary w-auto min-w-[170px] px-6"
              >
                Recover App
              </button>
              <Link
                href="/"
                className="btn-secondary inline-flex w-auto min-w-[170px] items-center justify-center px-6"
              >
                Home
              </Link>
            </div>

            <p className="mt-6 font-mono text-xs text-[var(--muted)]">
              {error.digest ? `Error digest: ${error.digest}` : 'No digest provided'}
            </p>

            <p className="mt-2 break-all font-mono text-xs text-[var(--muted)]">
              {error.message ? `Message: ${error.message}` : 'Message unavailable'}
            </p>
          </section>
        </main>
      </body>
    </html>
  );
}
