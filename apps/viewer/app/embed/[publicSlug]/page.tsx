import { notFound } from 'next/navigation';

import { TourViewer } from '@/components/TourViewer';
import { recordTourView } from '@/lib/analytics';
import { resolveBranding } from '@/lib/branding';
import { getPublicTourBySlug } from '@/lib/tours';

interface PageProps {
  params: Promise<{ publicSlug: string }>;
}

export const dynamic = 'force-dynamic';

export default async function EmbedPage({ params }: PageProps): Promise<JSX.Element> {
  const { publicSlug } = await params;
  const tour = await getPublicTourBySlug(publicSlug);
  if (!tour || !tour.manifestUrl) notFound();

  void recordTourView(tour.id);

  const branding = resolveBranding(tour.tenant.brandConfig, tour.branding);

  return (
    <main
      className="fixed inset-0"
      style={{ backgroundColor: branding.primaryColor }}
    >
      <TourViewer
        manifestUrl={tour.manifestUrl}
        hotspots={tour.hotspots}
        walkpoints={tour.walkpoints}
        posterUrl={tour.posterUrl}
        branding={tour.branding}
      />
      {branding.watermark ? (
        <div className="absolute bottom-2 right-2 text-[10px] uppercase tracking-widest opacity-60 pointer-events-none">
          powered by reloaded
        </div>
      ) : null}
    </main>
  );
}
