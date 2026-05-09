'use client';

import { useEffect, useRef, useState } from 'react';
import type { Hotspot, Walkpoint } from '@reloaded/shared';

interface TourViewerProps {
  manifestUrl: string;
  hotspots: Hotspot[];
  walkpoints: Walkpoint[];
  posterUrl: string | null;
  branding?: Record<string, unknown>;
}

export function TourViewer({
  manifestUrl,
  hotspots,
  walkpoints,
  posterUrl,
  branding,
}: TourViewerProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (!started || !containerRef.current) return;
    const container = containerRef.current;
    let dispose: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      try {
        const { createViewer } = await import('@reloaded/viewer-sdk');
        if (cancelled) return;
        const viewer = await createViewer({
          container,
          manifestUrl,
          hotspots,
          walkpoints,
          mode: 'orbit',
          branding,
          onProgress: (p) => setProgress(p),
          onError: (err) => setError(err.message),
        });
        dispose = () => viewer.destroy();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [started, manifestUrl, hotspots, walkpoints, branding]);

  if (!started) {
    return (
      <button
        type="button"
        onClick={() => setStarted(true)}
        className="relative w-full h-full overflow-hidden bg-black flex items-center justify-center group"
      >
        {posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-90 transition"
          />
        ) : null}
        <span className="relative z-10 px-6 py-3 rounded-full bg-white text-black font-medium shadow-lg">
          Avvia tour 3D
        </span>
      </button>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black text-red-300 text-sm p-4 text-center">
        Errore caricamento tour: {error}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black">
      <div ref={containerRef} className="absolute inset-0" />
      {progress < 1 ? (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
          <div
            className="h-full bg-white transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
