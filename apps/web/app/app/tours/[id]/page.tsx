import Link from 'next/link';
import { notFound } from 'next/navigation';

import { apiFetch, type ApiError } from '@/lib/api';

interface TourDetail {
  id: string;
  status: string;
  propertyId: string;
  uploadBundleKey: string | null;
  splatManifestKey: string | null;
  thumbnailKey: string | null;
  createdAt: string;
  publishedAt: string | null;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'In bozza',
  UPLOADING: 'In upload',
  QUEUED: 'In coda',
  COLMAP: 'Stima camere',
  TRAINING: 'Training 3DGS',
  POSTPROCESS: 'Generazione LOD',
  READY: 'Pronto',
  FAILED: 'Errore',
};

export default async function TourDetailPage({ params }: PageProps): Promise<JSX.Element> {
  const { id } = await params;
  let tour: TourDetail;
  try {
    tour = await apiFetch<TourDetail>(`/api/v1/tours/${id}`);
  } catch (err) {
    if ((err as ApiError).status === 404) notFound();
    throw err;
  }

  const isReady = tour.status === 'READY';
  const isProcessing =
    tour.status === 'QUEUED' ||
    tour.status === 'COLMAP' ||
    tour.status === 'TRAINING' ||
    tour.status === 'POSTPROCESS';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          href={`/app/properties/${tour.propertyId}`}
          className="text-sm text-[var(--muted-foreground)] hover:underline"
        >
          ← Torna all&apos;immobile
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Tour {tour.id.slice(0, 8)}</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Stato: <span className="font-mono">{STATUS_LABEL[tour.status] ?? tour.status}</span>
        </p>
      </div>

      {tour.status === 'DRAFT' && !tour.uploadBundleKey ? (
        <div className="border border-[var(--border)] rounded-md p-6 space-y-3">
          <p className="text-sm">Nessun video caricato. Inizia caricando il video del tour.</p>
          <Link
            href={`/app/tours/${tour.id}/upload`}
            className="inline-flex px-4 py-2 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium"
          >
            Carica video
          </Link>
        </div>
      ) : null}

      {isProcessing ? (
        <div className="border border-[var(--border)] rounded-md p-6 space-y-3">
          <p className="text-sm font-medium">Elaborazione in corso…</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Tempo stimato: 30-60 minuti. Puoi chiudere la pagina, ti avviseremo via email.
          </p>
        </div>
      ) : null}

      {isReady ? (
        <div className="border border-[var(--border)] rounded-md p-6 space-y-3">
          <p className="text-sm font-medium text-green-700">✓ Tour pronto.</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Apri la pagina pubblica per condividere il tour.
          </p>
        </div>
      ) : null}

      {tour.status === 'FAILED' ? (
        <div className="border border-red-200 bg-red-50 rounded-md p-6 space-y-3">
          <p className="text-sm font-medium text-red-700">Elaborazione fallita.</p>
          <p className="text-xs text-red-600">
            Riprova caricando un nuovo video con luce migliore o movimenti più lenti.
          </p>
          <Link
            href={`/app/tours/${tour.id}/upload`}
            className="inline-flex px-3 py-1.5 rounded-md border border-red-300 text-red-700 text-sm"
          >
            Carica nuovo video
          </Link>
        </div>
      ) : null}
    </div>
  );
}
