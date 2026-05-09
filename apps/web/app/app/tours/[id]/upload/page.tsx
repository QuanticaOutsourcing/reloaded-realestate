import Link from 'next/link';
import { notFound } from 'next/navigation';

import { apiFetch, type ApiError } from '@/lib/api';
import { UploadWizard } from './UploadWizard';

interface TourSummary {
  id: string;
  status: string;
  uploadBundleKey: string | null;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

export default async function TourUploadPage({ params }: PageProps): Promise<JSX.Element> {
  const { id } = await params;
  let tour: TourSummary;
  try {
    tour = await apiFetch<TourSummary>(`/api/v1/tours/${id}`);
  } catch (err) {
    if ((err as ApiError).status === 404) notFound();
    throw err;
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div>
        <Link
          href={`/app/tours/${id}`}
          className="text-sm text-[var(--muted-foreground)] hover:underline"
        >
          ← Torna al tour
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Carica il video</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Cattura un video di 1-3 minuti dell&apos;immobile, muovendoti lentamente
          per coprire ogni stanza. Lo elaboriamo in tour 3D.
        </p>
      </div>

      <UploadWizard tourId={id} initialStatus={tour.status} />
    </div>
  );
}
