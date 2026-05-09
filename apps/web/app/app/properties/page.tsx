import Link from 'next/link';

import { apiFetch } from '@/lib/api';

interface PropertyRow {
  id: string;
  title: string;
  type: string;
  status: string;
  sizeM2: number | null;
  city: string | null;
  createdAt: string;
}

export const dynamic = 'force-dynamic';

export default async function PropertiesListPage(): Promise<JSX.Element> {
  const properties = await apiFetch<PropertyRow[]>('/api/v1/properties').catch(
    () => [] as PropertyRow[],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Immobili</h1>
        <Link
          href="/app/properties/new"
          className="px-3 py-1.5 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-sm"
        >
          + Nuovo
        </Link>
      </div>

      {properties.length === 0 ? (
        <div className="border border-dashed border-[var(--border)] rounded-md p-8 text-center text-sm text-[var(--muted-foreground)]">
          Nessun immobile.
        </div>
      ) : (
        <table className="w-full text-sm border border-[var(--border)] rounded-md overflow-hidden">
          <thead className="bg-[var(--muted)] text-left">
            <tr>
              <th className="px-3 py-2 font-medium">Titolo</th>
              <th className="px-3 py-2 font-medium">Tipo</th>
              <th className="px-3 py-2 font-medium">Città</th>
              <th className="px-3 py-2 font-medium">m²</th>
              <th className="px-3 py-2 font-medium">Stato</th>
            </tr>
          </thead>
          <tbody>
            {properties.map((p) => (
              <tr key={p.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2">
                  <Link href={`/app/properties/${p.id}`} className="hover:underline">
                    {p.title}
                  </Link>
                </td>
                <td className="px-3 py-2">{p.type}</td>
                <td className="px-3 py-2">{p.city ?? '—'}</td>
                <td className="px-3 py-2">{p.sizeM2 ?? '—'}</td>
                <td className="px-3 py-2">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
