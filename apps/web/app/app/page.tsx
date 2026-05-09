import Link from 'next/link';

import { apiFetch } from '@/lib/api';

interface TenantMe {
  id: string;
  slug: string;
  name: string;
  vertical: 'REAL_ESTATE' | 'HOSPITALITY';
  status: string;
}

interface PropertyRow {
  id: string;
  title: string;
  type: string;
  status: string;
  city: string | null;
  createdAt: string;
}

export const dynamic = 'force-dynamic';

export default async function DashboardHome(): Promise<JSX.Element> {
  const [tenant, properties] = await Promise.all([
    apiFetch<TenantMe>('/api/v1/tenants/me'),
    apiFetch<PropertyRow[]>('/api/v1/properties').catch(() => [] as PropertyRow[]),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          {tenant.vertical === 'HOSPITALITY' ? 'Hospitality' : 'Real estate'} · /{tenant.slug}
        </p>
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            Immobili recenti
          </h2>
          <Link
            href="/app/properties/new"
            className="text-sm px-3 py-1.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]"
          >
            + Nuovo immobile
          </Link>
        </div>
        {properties.length === 0 ? (
          <div className="mt-4 border border-dashed border-[var(--border)] rounded-md p-8 text-center text-sm text-[var(--muted-foreground)]">
            Nessun immobile ancora. Inizia creando il primo.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--border)] border border-[var(--border)] rounded-md">
            {properties.slice(0, 5).map((p) => (
              <li key={p.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <Link href={`/app/properties/${p.id}`} className="font-medium hover:underline">
                    {p.title}
                  </Link>
                  {p.city ? (
                    <p className="text-xs text-[var(--muted-foreground)]">{p.city}</p>
                  ) : null}
                </div>
                <span className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
                  {p.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
