import { notFound } from 'next/navigation';

import { TourViewer } from '@/components/TourViewer';
import { recordTourView } from '@/lib/analytics';
import { resolveBranding } from '@/lib/branding';
import { getPublicTourBySlug } from '@/lib/tours';

interface PageProps {
  params: Promise<{ publicSlug: string }>;
}

export const dynamic = 'force-dynamic';

export default async function TourPage({ params }: PageProps): Promise<JSX.Element> {
  const { publicSlug } = await params;
  const tour = await getPublicTourBySlug(publicSlug);
  if (!tour || !tour.manifestUrl) notFound();

  void recordTourView(tour.id);

  const branding = resolveBranding(tour.tenant.brandConfig, tour.branding);

  return (
    <main
      className="fixed inset-0 flex flex-col"
      style={{ backgroundColor: branding.primaryColor }}
    >
      <header
        className="flex items-center justify-between px-4 py-3 border-b border-white/10 backdrop-blur z-20"
        style={{ backgroundColor: `${branding.primaryColor}cc` }}
      >
        <div className="flex items-center gap-3">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={tour.tenant.name}
              className="h-7 w-auto"
            />
          ) : null}
          <div>
            <h1
              className="text-sm font-semibold leading-tight"
              style={{ color: branding.accentColor }}
            >
              {tour.property.title}
            </h1>
            {tour.property.city ? (
              <p className="text-xs opacity-60" style={{ color: branding.accentColor }}>
                {tour.property.city}
              </p>
            ) : null}
          </div>
        </div>
        <div className="text-xs opacity-70" style={{ color: branding.accentColor }}>
          {tour.tenant.name}
        </div>
      </header>

      <section className="flex-1 relative">
        <TourViewer
          manifestUrl={tour.manifestUrl}
          hotspots={tour.hotspots}
          walkpoints={tour.walkpoints}
          posterUrl={tour.posterUrl}
          branding={tour.branding}
        />
        {branding.watermark ? (
          <div className="absolute bottom-3 right-3 text-[10px] uppercase tracking-widest opacity-60 pointer-events-none">
            powered by reloaded
          </div>
        ) : null}
      </section>
    </main>
  );
}
