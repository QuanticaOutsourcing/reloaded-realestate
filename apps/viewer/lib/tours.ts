import 'server-only';
import { prisma } from '@reloaded/db';
import type { Hotspot, Walkpoint } from '@reloaded/shared';

export interface PublicTour {
  id: string;
  status: string;
  manifestUrl: string | null;
  thumbnailUrl: string | null;
  posterUrl: string | null;
  hotspots: Hotspot[];
  walkpoints: Walkpoint[];
  branding: Record<string, unknown>;
  property: {
    title: string;
    type: string;
    city: string | null;
  };
  tenant: {
    name: string;
    slug: string;
    brandConfig: Record<string, unknown>;
  };
}

/**
 * Resolve a tour by its property publicSlug. Returns the latest READY tour for
 * that property (or null if none).
 *
 * NOTE: this query intentionally bypasses RLS — public viewer pages are
 * unauthenticated. In production this connection should use the
 * `reloaded_admin` Postgres role (BYPASSRLS); the singleton from @reloaded/db
 * is fine while we are running on a single role.
 */
export async function getPublicTourBySlug(publicSlug: string): Promise<PublicTour | null> {
  const r2Base = process.env.R2_PUBLIC_URL?.replace(/\/$/, '') ?? '';

  const property = await prisma.property.findUnique({
    where: { publicSlug },
    select: {
      title: true,
      type: true,
      city: true,
      tenant: {
        select: { name: true, slug: true, brandConfig: true },
      },
      tours: {
        where: { status: 'READY' },
        orderBy: { publishedAt: 'desc' },
        take: 1,
        select: {
          id: true,
          status: true,
          splatManifestKey: true,
          thumbnailKey: true,
          posterKey: true,
          hotspots: true,
          walkpoints: true,
          branding: true,
        },
      },
    },
  });

  if (!property || property.tours.length === 0) return null;
  const tour = property.tours[0]!;

  return {
    id: tour.id,
    status: tour.status,
    manifestUrl: tour.splatManifestKey ? `${r2Base}/${tour.splatManifestKey}` : null,
    thumbnailUrl: tour.thumbnailKey ? `${r2Base}/${tour.thumbnailKey}` : null,
    posterUrl: tour.posterKey ? `${r2Base}/${tour.posterKey}` : null,
    hotspots: (tour.hotspots as Hotspot[] | null) ?? [],
    walkpoints: (tour.walkpoints as Walkpoint[] | null) ?? [],
    branding: (tour.branding as Record<string, unknown> | null) ?? {},
    property: {
      title: property.title,
      type: property.type,
      city: property.city,
    },
    tenant: {
      name: property.tenant.name,
      slug: property.tenant.slug,
      brandConfig: (property.tenant.brandConfig as Record<string, unknown> | null) ?? {},
    },
  };
}
