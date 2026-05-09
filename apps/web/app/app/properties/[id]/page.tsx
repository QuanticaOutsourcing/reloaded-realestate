import Link from 'next/link';
import { notFound } from 'next/navigation';

import { apiFetch, type ApiError } from '@/lib/api';
import { CreateTourButton } from './CreateTourButton';

interface PropertyDetail {
  id: string;
  title: string;
  type: string;
  status: string;
  sizeM2: number | null;
  city: string | null;
  address: string | null;
  publicSlug: string;
  tours?: Array<{ id: string; status: string; createdAt: string }>;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

export default async function PropertyDetailPage({
  params,
}: PageProps): Promise<JSX.Element> {
  const { id } = await params;
  let property: PropertyDetail;
  try {
    property = await apiFetch<PropertyDetail>(`/api/v1/properties/${id}`);
  } catch (err) {
    if ((err as ApiError).status === 404) notFound();
    throw err;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/app/properties"
            className="text-sm text-[var(--muted-foreground)] hover:underline"
          >
            ← Tutti gli immobili
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{property.title}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            {property.type}
            {property.city ? ` · ${property.city}` : ''}
            {property.sizeM2 ? ` · ${property.sizeM2} m²` : ''}
          </p>
        </div>
        <span className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
          {property.status}
        </span>
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            Tour
          </h2>
          <CreateTourButton propertyId={property.id} />
        </div>
        <p className="mt-3 text-sm text-[var(--muted-foreground)]">
          Crea un tour per iniziare il flusso di upload del video.
        </p>
      </section>
    </div>
  );
}
